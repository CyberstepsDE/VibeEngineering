#!/usr/bin/env node
// Checks a knowledge base made by /knowledge-base:
//   node check-kb.mjs <folder>
// 1. every relative link between documents points at something that exists;
// 2. every note can be reached from the start page by following links;
// 3. every decision says its status, date and source.
// Reads only. Exit 0 = clean, 1 = problems listed, 2 = wrong call.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

const root = resolve(process.argv[2] ?? '.')
const start = join(root, 'README.md')
if (!existsSync(start)) {
  console.error(`No README.md (the start page) in ${root}`)
  process.exit(2)
}

// The inbox is not sorted yet, templates are not notes, and instruction files
// are read by the agent without a link.
const SKIP_DIRS = new Set(['node_modules', 'inbox', 'templates'])
const NOT_NOTES = new Set(['AGENTS.md', 'CLAUDE.md'])

const notes = []
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path)
    } else if (entry.name.endsWith('.md')) notes.push(path)
  }
}
walk(root)

const show = (path) => relative(root, path).split(sep).join('/')
const problems = []
const linksOf = new Map()

for (const note of notes) {
  // Links inside code are examples, not links.
  const text = readFileSync(note, 'utf8')
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '')
    .replace(/`[^`\n]*`/g, '')
  const targets = []
  for (const [, angled, plain] of text.matchAll(/\]\((?:<([^>\n]+)>|((?:[^()\s]|\([^()\s]*\))+))(?:\s+"[^"\n]*")?\)/g)) {
    const link = angled ?? plain
    if (/^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith('#')) continue
    let path = link.split('#')[0]
    try {
      path = decodeURIComponent(path)
    } catch {
      // A bare "%" in a file name: use the link as written.
    }
    let target = resolve(dirname(note), path)
    if (!existsSync(target)) {
      problems.push(`broken link: ${show(note)} -> ${link}`)
      continue
    }
    if (statSync(target).isDirectory()) target = join(target, 'README.md')
    targets.push(target)
  }
  linksOf.set(note, targets)
}

const reached = new Set([start])
for (const note of reached) for (const target of linksOf.get(note) ?? []) reached.add(target)
for (const note of notes) {
  if (!reached.has(note) && !NOT_NOTES.has(show(note))) {
    problems.push(`no path from README.md: ${show(note)}`)
  }
}

for (const note of notes) {
  if (!/^decisions\/(?!README\.md$)/.test(show(note))) continue
  const text = readFileSync(note, 'utf8')
  for (const field of ['Status', 'Date', 'Source']) {
    if (!new RegExp(`^- ${field}:[ \\t]*\\S`, 'm').test(text)) {
      problems.push(`decision without "${field}": ${show(note)}`)
    }
  }
}

for (const problem of problems) console.log(problem)
console.log(`${notes.length} notes, ${problems.length} problems`)
process.exit(problems.length ? 1 : 0)
