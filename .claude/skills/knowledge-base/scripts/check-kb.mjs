#!/usr/bin/env node
// Checks a knowledge base. Reads only, needs nothing but Node.js.
//   node check-kb.mjs <folder>           a base built by /knowledge-base: its rules, strictly
//   node check-kb.mjs --audit <folder>   somebody's existing vault: what is there, no rules assumed
//   --skip <folder inside it>            never opened; repeat it for each one
// Exit 0 = clean (an audit always ends with 0 once it has read something),
// 1 = problems listed, 2 = nothing could be checked.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'

const stop = (why) => {
  console.error(why)
  process.exit(2)
}
let options
try {
  options = parseArgs({ allowPositionals: true, options: { audit: { type: 'boolean' }, skip: { type: 'string', multiple: true } } })
} catch (error) {
  stop(error.message)
}
if (options.positionals.length > 1) stop(`One folder at a time, and quote a name with spaces: ${options.positionals.join(' | ')}`)
const audit = options.values.audit
const root = resolve(options.positionals[0] ?? '.')
if (!existsSync(root) || !statSync(root).isDirectory()) stop(`Not a folder: ${root}`)

// "hr" also means HR: most disks here do not tell them apart.
const loose = (path) => path.normalize('NFC').toLowerCase()
const skipped = new Set((options.values.skip ?? []).map((folder) => resolve(root, folder)))
const isSkipped = (path) => [...skipped].some((folder) => (loose(path) + sep).startsWith(loose(folder) + sep))
const met = new Set()
const show = (path) => relative(root, path).split(sep).join('/')
const isIndex = (path) => basename(path) === 'index.md'
const isLog = (path) => basename(path) === 'log.md'
// Read by the agent without a link, and not notes.
const INSTRUCTIONS = new Set(['AGENTS.md', 'CLAUDE.md', 'README.md'])

// 1. Find every file. Dot folders (.obsidian, .git) are not part of a base.
const notes = []
const unread = []
const files = new Set()
const folders = new Set([root])
const walk = (dir) => {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    unread.push(show(dir) + '/')
    return
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const path = join(dir, entry.name)
    if (isSkipped(path)) {
      met.add(loose(path))
      continue
    }
    // A symbolic link can point at anything on this computer, so it is named and not followed.
    if (entry.isSymbolicLink()) unread.push(`${show(path)} (a symbolic link)`)
    else if (entry.isDirectory()) {
      folders.add(path)
      walk(path)
    } else {
      files.add(path)
      if (entry.name.toLowerCase().endsWith('.md')) notes.push(path)
    }
  }
}
walk(root)
// Nothing has been read yet. A misspelled folder, or one named by another path, would mean
// reading what the person asked us not to read.
for (const folder of skipped) if (!met.has(loose(folder))) stop(`No such folder to skip in ${root}: ${folder}`)

// 2. Read every note.
const textOf = new Map()
for (const note of notes) {
  try {
    textOf.set(note, readFileSync(note, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'))
  } catch {
    unread.push(show(note))
  }
}
const found = notes.length
const read = textOf.size
if (read === 0) stop(`No Markdown notes could be read in ${root} (found: ${found})`)

// Top-level "key: value" lines only, which is all a base made here uses.
// undefined = no frontmatter, null = it starts but cannot be read.
const frontmatter = (text) => {
  if (!text.startsWith('---\n')) return undefined
  const end = text.indexOf('\n---', 3)
  if (end === -1) return null
  const fields = {}
  for (const line of text.slice(4, end).split('\n')) {
    if (!line.trim() || /^[\s#-]/.test(line)) continue
    const match = /^([^:]+):(?:\s+(.*))?$/.exec(line)
    if (!match || match[1] in fields) return null
    fields[match[1]] = (match[2] ?? '').replace(/^(["'])(.*)\1$/, '$2').trim()
  }
  return fields
}
const fieldsOf = new Map([...textOf].map(([note, text]) => [note, frontmatter(text)]))

// 3. Follow every link: [text](file), [text][id] with its "[id]: file" line, and [[wikilinks]].
// Links written as HTML are not followed. A target is looked up in the list of files found
// above and never on the disk: on Windows, merely testing a path like \\server\x that
// somebody put in a note would connect to that server.
const byName = new Map()
for (const file of files) {
  const name = loose(basename(file))
  for (const key of new Set([name, name.replace(/\.md$/, '')])) byName.set(key, [...(byName.get(key) ?? []), file])
}
// How Obsidian finds a note: by the end of its path, with or without ".md".
const named = (path) => {
  const wanted = loose(path.trim())
  return (byName.get(wanted.split('/').at(-1)) ?? []).filter((file) => {
    const whole = '/' + loose(show(file))
    return whole.endsWith('/' + wanted) || whole.endsWith('/' + wanted + '.md')
  })
}
const slug = (heading) => heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
const headings = (note) =>
  new Set([...(textOf.get(note) ?? '').matchAll(/^#{1,6}\s+(.+?)\s*#*$|^(.+)\n=+[ \t]*$/gm)].map((match) => slug(match[1] ?? match[2])))
const decode = (text) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text // A bare "%" in a file name: use the link as written.
  }
}

// Exact letter case, because a link that works on this disk may not on another.
// macOS may store an accented name in a different Unicode form than the link has.
const exact = new Map([...files, ...folders].map((path) => [path.normalize('NFC'), path]))
const anyCase = new Set([...exact.keys()].map(loose))
const inside = (path) => path === root || (path.startsWith(root + sep) && !show(path).split('/').some((part) => part.startsWith('.')) && !isSkipped(path))

const broken = []
const wrongCase = []
const outside = []
const folderLinks = []
const missingHeading = []
const ambiguous = []
const wikilinks = []
const linksOf = new Map()
for (const [note, text] of textOf) {
  // Links inside code are examples, not links.
  const prose = text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '').replace(/`[^`\n]*`/g, '')
  const targets = new Set()
  linksOf.set(note, targets)
  const follow = (target, anchor, written) => {
    targets.add(target)
    if (anchor && !anchor.startsWith('^') && textOf.has(target) && !headings(target).has(slug(anchor))) {
      missingHeading.push(`${show(note)} -> ${written}`)
    }
  }
  const followNamed = (matches, anchor, written) => {
    if (matches.length > 1) ambiguous.push(`${show(note)} -> ${written} could be ${matches.map(show).join(' or ')}`)
    follow(matches[0], anchor, written)
  }
  const inline = /\]\((?:<([^>\n]+)>|((?:[^()\s]|\([^()\s]*\))+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\)/g
  // An "[id]: file" line is a link only where the text uses that id.
  const definition = /^ {0,3}\[([^\]^][^\]]*)\]:[ \t]+(?:<([^>\n]+)>|(\S+)).*$/gm
  const used = new Set([...prose.replace(definition, '').matchAll(/\[([^[\]\n]+)\](?!\(|\[[^\]])/g)].map((match) => loose(match[1])))
  const defined = [...prose.matchAll(definition)].filter((match) => used.has(loose(match[1]))).map((match) => match.slice(1))
  for (const [, angled, plain] of [...prose.matchAll(inline), ...defined]) {
    const link = angled ?? plain
    if (/^[a-z][a-z0-9+.-]*:/i.test(link)) continue
    const [path, anchor] = link.split('#').map(decode)
    const wanted = path === '' ? note : path.startsWith('/') ? resolve(join(root, path)) : resolve(dirname(note), path)
    const target = exact.get(wanted.normalize('NFC'))
    // A base built here writes the whole relative path. A vault may also leave out ".md" or
    // start at its main folder, and Obsidian opens that too.
    const sameFolder = exact.get(wanted.normalize('NFC') + '.md')
    const matches = !audit || files.has(target) ? [] : sameFolder ? [sameFolder] : named(path.replace(/^\//, ''))
    if (!inside(wanted)) outside.push(`${show(note)} -> ${link}`)
    else if (matches.length) followNamed(matches, anchor, link)
    else if (!target) (anyCase.has(loose(wanted)) ? wrongCase : broken).push(`${show(note)} -> ${link}`)
    // Obsidian does not open a folder link: it makes an empty note of that name.
    else if (folders.has(target)) folderLinks.push(`${show(note)} -> ${link}`)
    else follow(target, anchor, link)
  }
  for (const [, link] of prose.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
    wikilinks.push(`${show(note)} -> [[${link}]]`)
    const [path, ...rest] = link.split('|')[0].replace(/\\$/, '').split('#')
    if (path.trim() === '') {
      follow(note, rest.at(-1), `[[${link}]]`)
      continue
    }
    // With the setting "relative path" Obsidian writes [[../Note]] from the note's own folder;
    // [[/Note]] starts at the main folder.
    const near = /^\.{0,2}\//.test(path) && resolve(path.startsWith('/') ? root : dirname(note), path.trim().replace(/^\/+/, ''))
    if (near && !inside(near)) {
      outside.push(`${show(note)} -> [[${link}]]`)
      continue
    }
    const here = near && (exact.get(near.normalize('NFC') + '.md') ?? exact.get(near.normalize('NFC')))
    const matches = here ? [here] : named(near ? show(near) : path)
    if (matches.length === 0) broken.push(`${show(note)} -> [[${link}]]`)
    else followNamed(matches, rest.at(-1), `[[${link}]]`)
  }
}

const incoming = new Map([...textOf.keys()].map((note) => [note, 0]))
for (const [note, targets] of linksOf) {
  for (const target of targets) if (target !== note && incoming.has(target)) incoming.set(target, incoming.get(target) + 1)
}
const today = new Date().toISOString().slice(0, 10)
// Date.parse alone turns 31 February into 3 March.
const isDay = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)
const isStale = (fields) => /^\d{4}-\d{2}-\d{2}/.test(fields?.stale_after ?? '') && fields.stale_after.slice(0, 10) <= today
const badLogDates = (text) => [...text.matchAll(/^## +(.*)$/gm)].map((match) => match[1].trim()).filter((day) => !isDay(day))

if (audit) auditVault()
else checkBase()

function auditVault() {
  console.log(`Read ${read} of ${found} Markdown notes, and saw ${files.size - found} other files, in ${root}`)
  if (skipped.size) console.log(`Not opened, as asked: ${[...skipped].map(show).join(', ')}. A [[link]] to a note in there is listed as broken.`)
  const same = new Map()
  for (const [note, text] of textOf) {
    if (!text.trim()) continue
    const key = createHash('sha256').update(text).digest('hex')
    same.set(key, [...(same.get(key) ?? []), show(note)])
  }
  const all = [...textOf.keys()]
  const noIncoming = all.filter((note) => incoming.get(note) === 0 && !INSTRUCTIONS.has(show(note)))
  const section = (title, lines) => {
    console.log(`\n${title}: ${lines.length}`)
    for (const line of lines.slice(0, 50)) console.log(`  ${line}`)
    if (lines.length > 50) console.log(`  ... and ${lines.length - 50} more`)
  }
  section('Could not be read', unread)
  section('Broken links', broken)
  section('Links with other upper and lower case than the file', wrongCase)
  section('Links to a folder (Obsidian cannot open them)', folderLinks)
  section('Links to a heading that is not there', missingHeading)
  section('Links that leave this folder (not checked)', outside)
  section('Links that fit more than one note', ambiguous)
  section('Notes no other note links to', noIncoming.map(show))
  section('Of these, notes that link to nothing either', noIncoming.filter((note) => linksOf.get(note).size === 0).map(show))
  section('Exact copies', [...same.values()].filter((group) => group.length > 1).map((group) => group.join(' = ')))
  section('Empty notes', all.filter((note) => !textOf.get(note).replace(/^---\n[\s\S]*?\n---/, '').trim()).map(show))
  section('Properties that cannot be read simply', all.filter((note) => fieldsOf.get(note) === null).map(show))
  section('Past their stale_after date', all.filter((note) => isStale(fieldsOf.get(note))).map(show))
  console.log(`\nFollowed Markdown links and [[wikilinks]] (${wikilinks.length} of these), not links written as HTML.`)
  console.log(`Notes with properties: ${all.filter((note) => fieldsOf.get(note)).length}.`)
  console.log(`Start page index.md: ${textOf.has(join(root, 'index.md')) ? 'yes' : 'no'}. History log.md: ${textOf.has(join(root, 'log.md')) ? 'yes' : 'no'}.`)
}

function checkBase() {
  const start = join(root, 'index.md')
  if (!textOf.has(start)) stop(`No index.md (the start page) in ${root}. For a vault made another way, use --audit.`)
  const problems = [
    ...unread.map((path) => `cannot be read: ${path}`),
    ...Object.entries({
      'broken link': broken,
      'wrong upper or lower case': wrongCase,
      'link the index.md, not the folder': folderLinks,
      'no such heading': missingHeading,
      'use a Markdown link': wikilinks,
    }).flatMap(([what, lines]) => lines.filter((line) => !line.startsWith('inbox/')).map((line) => `${what}: ${line}`)),
  ]
  const review = []
  const add = (what, note) => problems.push(`${what}: ${show(note)}`)
  if (!fieldsOf.get(start)?.okf_version) add('no okf_version', start)
  if (!textOf.has(join(root, 'log.md'))) problems.push('no log.md')

  const reached = new Set([start])
  for (const note of reached) for (const target of linksOf.get(note) ?? []) reached.add(target)

  for (const [note, text] of textOf) {
    const name = show(note)
    // The inbox is not sorted yet.
    if (name.startsWith('inbox/') || INSTRUCTIONS.has(name)) continue
    if (!reached.has(note)) add('no path from index.md', note)
    if (isLog(note)) {
      if (fieldsOf.get(note) !== undefined) add('a log has no frontmatter', note)
      for (const day of badLogDates(text)) problems.push(`log heading is not a date: ${name} -> ${day}`)
      continue
    }
    if (isIndex(note)) {
      if (note !== start && fieldsOf.get(note) !== undefined) add('an index below the start page has no frontmatter', note)
      continue
    }
    const index = join(dirname(note), 'index.md')
    if (!linksOf.get(index)?.has(note)) problems.push(`not listed in ${show(index)}: ${name}`)
    const fields = fieldsOf.get(note)
    if (!fields) {
      add(fields === null ? 'frontmatter cannot be read' : 'no frontmatter', note)
      continue
    }
    for (const field of ['type', 'description']) if (!fields[field]) add(`no ${field}`, note)
    if (fields.status && !['draft', 'stable', 'deprecated'].includes(fields.status)) add(`status "${fields.status}" is not draft, stable or deprecated`, note)
    for (const field of ['recorded', 'checked', 'stale_after']) {
      if (fields[field] && !isDay(fields[field])) add(`${field} is not a YYYY-MM-DD date`, note)
    }
    // People often remember only the month or the year something happened.
    if (fields.date && fields.date !== 'unknown' && !isDay(fields.date) && !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(fields.date)) {
      add('date is not YYYY-MM-DD, YYYY-MM, YYYY or unknown', note)
    }
    if (isStale(fields)) review.push(name)
    if (fields.superseded_by) {
      const path = decode(fields.superseded_by)
      const next = exact.get((path.startsWith('/') ? join(root, path) : resolve(dirname(note), path)).normalize('NFC'))
      if (!textOf.has(next)) add('superseded_by points at nothing', note)
      // Obsidian updates a link in the text when a note is renamed, not this field.
      else if (!linksOf.get(note).has(next)) add('superseded_by has no link to the same note in the text', note)
      if (fields.status !== 'deprecated') add('superseded_by without status: deprecated', note)
    }
    if (fields.type === 'Decision') {
      for (const field of ['date', 'recorded', 'source']) if (!fields[field]) add(`decision without ${field}`, note)
    }
  }
  for (const problem of problems) console.log(problem)
  if (review.length) console.log(`Past their review date, somebody has to check them: ${review.join(', ')}`)
  if (outside.length) console.log(`${outside.length} links leave this folder and were not checked, in: ${[...new Set(outside.map((line) => line.split(' -> ')[0]))].join(', ')}`)
  console.log(`Read ${read} of ${found} notes, ${problems.length} problems`)
  process.exitCode = problems.length ? 1 : 0
}
