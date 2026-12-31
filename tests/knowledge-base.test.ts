// Fixtures for the checker behind /knowledge-base: one clean base that must pass, one of
// each defect it promises to find, and the audit of a vault that follows none of our rules.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

const SKILL = join(process.cwd(), '.claude/skills/knowledge-base')
const SCRIPT = join(SKILL, 'scripts/check-kb.mjs')
const made: string[] = []

function check(files: Record<string, string>, ...flags: string[]) {
  const root = mkdtempSync(join(tmpdir(), 'kb-'))
  made.push(root)
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), text)
  }
  const run = spawnSync(process.execPath, [SCRIPT, ...flags, root], { encoding: 'utf8' })
  return { code: run.status, out: run.stdout + run.stderr }
}

afterEach(() => {
  for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true })
})

const note = (extra = '', body = 'text') => `---\ntype: Note\ndescription: D\n${extra}---\n\n${body}\n`
const decision = (extra = '', body = 'text') =>
  note(extra, body).replace('type: Note', 'type: Decision\ndate: 2026-01-05\nrecorded: 2026-02-01\nsource: owner, in conversation')
const START = '---\nokf_version: "0.3"\n---\n\n'
const LOG = '# Log\n\n## 2026-02-01\n\n* **Created**: the base.\n'
const BASE = {
  'index.md':
    START +
    '* [Offer](<areas/our offer (2026).md>) - D\n* [Again](areas/our%20offer%20(2026).md#price-list)\n* [Areas](areas/index.md)\n' +
    '* [Decisions](/decisions/index.md)\n* [Log](log.md)\n* [Web](https://example.com) `[not](a-link.md)`\n\n```\n[nor](this.md)\n```\n',
  'log.md': LOG,
  'AGENTS.md': 'rules',
  'areas/index.md': '* [Offer](our%20offer%20(2026).md) - D\n',
  'areas/our offer (2026).md': note('checked: 2026-02-01\n', '# Offer\n\n## Price list\n'),
  'decisions/index.md': '* [2](0002-two.md)\n* [1](0001-one.md)\n',
  'decisions/0001-one.md': decision('status: deprecated\nsuperseded_by: 0002-two.md\n', 'Replaced by [two suppliers](0002-two.md).').replace('2026-01-05', '2025-11'),
  'decisions/0002-two.md': decision('status: stable\n'),
  'inbox/raw.md': '[anything](nowhere.md) [[at all]]',
}

describe('check-kb on a base built here', () => {
  it('accepts a linked base: spaces, anchors, root links, web links, code and the inbox', () => {
    const result = check(BASE)
    expect(result.out).toContain('Read 9 of 9 notes, 0 problems')
    expect(result.code).toBe(0)
  })

  it.each<[string, Record<string, string>, string]>([
    ['a broken link', { 'log.md': LOG + '[gone](areas/gone.md)' }, 'broken link: log.md -> areas/gone.md'],
    ['a broken reference link', { 'log.md': LOG + '[x][1]\n\n[1]: areas/gone.md\n' }, 'broken link: log.md -> areas/gone.md'],
    ['a link in the wrong letter case', { 'log.md': LOG + '[x](Decisions/index.md)' }, 'log.md -> Decisions/index.md'],
    ['a link to a folder', { 'log.md': LOG + '[x](decisions/)' }, 'link the index.md, not the folder: log.md -> decisions/'],
    ['a missing heading', { 'log.md': LOG + '[x](decisions/index.md#none)' }, 'no such heading: log.md -> decisions/index.md#none'],
    ['a wikilink', { 'log.md': LOG + '[[0002-two]]' }, 'use a Markdown link: log.md -> [[0002-two]]'],
    ['a note nothing leads to', { 'areas/lost.md': note() }, 'no path from index.md: areas/lost.md'],
    ['a note its index does not list', { 'areas/lost.md': note() }, 'not listed in areas/index.md: areas/lost.md'],
    ['a note without frontmatter', { 'decisions/0002-two.md': 'text' }, 'no frontmatter: decisions/0002-two.md'],
    ['a decision without its source', { 'decisions/0002-two.md': decision().replace(/source.*\n/, '') }, 'decision without source: decisions/0002-two.md'],
    ['a decision without the day it was recorded', { 'decisions/0002-two.md': decision().replace(/recorded.*\n/, '') }, 'decision without recorded'],
    ['a status OKF does not know', { 'decisions/0002-two.md': decision('status: accepted\n') }, 'status "accepted"'],
    ['a date in another form', { 'decisions/0002-two.md': decision().replace('2026-01-05', '5.01.2026') }, 'date is not YYYY-MM-DD, YYYY-MM, YYYY or unknown'],
    ['a successor that is not there', { 'decisions/0001-one.md': decision('status: deprecated\nsuperseded_by: 0003.md\n') }, 'superseded_by points at nothing'],
    ['a successor the text does not link', { 'decisions/0001-one.md': decision('status: deprecated\nsuperseded_by: 0002-two.md\n') }, 'superseded_by has no link'],
    ['a replaced decision still marked as current', { 'decisions/0001-one.md': decision('superseded_by: 0002-two.md\n', '[two](0002-two.md)') }, 'superseded_by without status: deprecated'],
    ['a day that does not exist', { 'decisions/0002-two.md': decision().replace('2026-02-01', '2026-02-31') }, 'recorded is not a YYYY-MM-DD date'],
    ['properties in the log', { 'log.md': '---\ntype: Log\n---\n' + LOG }, 'a log has no frontmatter: log.md'],
    ['a log day in another form', { 'log.md': '## 1 February\n' }, 'log heading is not a date: log.md -> 1 February'],
    ['properties in an index below the start page', { 'decisions/index.md': note('', '[1](0001-one.md) [2](0002-two.md)') }, 'has no frontmatter: decisions/index.md'],
  ])('names %s', (_what, change, expected) => {
    const result = check({ ...BASE, ...change })
    expect(result.out).toContain(expected)
    expect(result.code).toBe(1)
  })

  it('lists a note past its review date, which is a question and not a fault', () => {
    const result = check({ ...BASE, 'decisions/0002-two.md': decision('stale_after: 2026-01-31\n') })
    expect(result.out).toContain('Past their review date, somebody has to check them: decisions/0002-two.md')
    expect(result.code).toBe(0)
  })

  it('says which links leave the folder, and does not look at what they point to', () => {
    const result = check({ ...BASE, 'log.md': LOG + '[a](../../nowhere/x.md)' })
    expect(result.out).toContain('1 links leave this folder and were not checked, in: log.md')
    expect(result.code).toBe(0)
  })

  it('says when there is no start page', () => {
    expect(check({ 'note.md': 'x' }).code).toBe(2)
  })
})

describe('check-kb --audit on a vault made another way', () => {
  it('says how much it read and lists what it found, without our rules', () => {
    const result = check(
      {
        'Home.md': '[[Clients|our clients]] [[Clients#Old]] [[gone]] ![[plan.png]] [[Notes/Same]] [[Twin]]',
        'Clients.md': '# New\n[[Home]]',
        'plan.png': '',
        'Notes/Same.md': 'one text',
        'Archive/Same.md': 'one text',
        'Notes/Twin.md': 'a',
        'Archive/Twin.md': 'b',
        'Empty.md': '',
      },
      '--audit',
    )
    expect(result.code).toBe(0)
    expect(result.out).toContain('Read 7 of 7 Markdown notes, and saw 1 other files')
    expect(result.out).toContain('Broken links: 1\n  Home.md -> [[gone]]')
    expect(result.out).toContain('heading that is not there: 1\n  Home.md -> [[Clients#Old]]')
    expect(result.out).toContain('fit more than one note: 1\n  Home.md -> [[Twin]]')
    expect(result.out).toMatch(/Exact copies: 1\n {2}(Archive|Notes)\/Same\.md = (Archive|Notes)\/Same\.md/)
    expect(result.out).toContain('Empty notes: 1\n  Empty.md')
  })

  it('understands every way of writing a link that Obsidian opens', () => {
    const result = check(
      {
        'Home.md': '[a](Three%20laws) [b](Projects/Plan) [c](Plan.md) [d](nowhere)',
        'Three laws.md': '[home](Home.md)',
        'Projects/Plan.md': '[a](Projects/Budget) [b](../Three%20laws)',
        'Projects/Budget.md':
          '[[../Home]] [[./Plan]] [[../Archive/Home|old]] [[Three laws.md]] [[projects/plan]] [[/Home]] [[#Part]] [[../Projects/Plan#^x1]] ![[../plan.png]]\n\n## Part\n',
        'Archive/Home.md': '[[../../elsewhere]]',
        'plan.png': '',
      },
      '--audit',
    )
    expect(result.out).toContain('Broken links: 1\n  Home.md -> nowhere')
    expect(result.out).toContain('not checked): 1\n  Archive/Home.md -> [[../../elsewhere]]')
    expect(result.out).toContain('heading that is not there: 0')
    expect(result.out).toContain('Notes no other note links to: 0')
  })

  it('reads a link title in single quotes', () => {
    const result = check({ 'Home.md': "[Plan](Plan.md 'Our plan')", 'Plan.md': '[home](Home.md)' }, '--audit')
    expect(result.out).toContain('Notes no other note links to: 0')
  })

  it('counts a reference definition only where the text uses it', () => {
    const result = check({ 'Home.md': 'Plain text. [Plan][p] [Two] [Three][]\n\n[old]: missing.md\n[plan]: missing.md\n[three]: none.md\n[p]: gone.md\n[two]: lost.md "T"\n' }, '--audit')
    expect(result.out).toContain('Broken links: 3\n  Home.md -> none.md\n  Home.md -> gone.md\n  Home.md -> lost.md')
  })

  it('knows a heading underlined with ===', () => {
    const result = check({ 'Home.md': '[a](Plan.md#our-plan)', 'Plan.md': 'Our plan\n===\n' }, '--audit')
    expect(result.out).toContain('heading that is not there: 0')
  })

  it('does not open a folder it was told to skip, and refuses a misspelled one', () => {
    const vault = { 'Home.md': '[pay](HR/pay.md)', 'HR/pay.md': '[secret](salary-of-ann.md)' }
    const result = check(vault, '--audit', '--skip', 'HR')
    expect(result.out).toContain('Read 1 of 1 Markdown notes')
    expect(result.out).toContain('Not opened, as asked: HR')
    expect(result.out).not.toContain('salary')
    expect(check(vault, '--audit', '--skip', 'hr').out).toContain('Read 1 of 1 Markdown notes')
    for (const wrong of [['Hr-files'], ['../HR'], ['HR', 'Payroll']]) {
      const refused = check(vault, '--audit', '--skip', ...wrong)
      expect(refused.code).toBe(2)
      expect(refused.out).not.toContain('salary')
    }
  })

  // Creating a symbolic link needs a special right on Windows.
  it.skipIf(process.platform === 'win32')('names a symbolic link and does not follow it', () => {
    const elsewhere = mkdtempSync(join(tmpdir(), 'kb-'))
    const root = mkdtempSync(join(tmpdir(), 'kb-'))
    made.push(elsewhere, root)
    writeFileSync(join(elsewhere, 'key.md'), '[private](private-key.md)')
    writeFileSync(join(root, 'Home.md'), 'text')
    symlinkSync(join(elsewhere, 'key.md'), join(root, 'key.md'))
    symlinkSync(elsewhere, join(root, 'folder'))
    symlinkSync(join(elsewhere, 'key.md'), join(root, 'index.md'))
    const run = spawnSync(process.execPath, [SCRIPT, '--audit', root], { encoding: 'utf8' })
    expect(run.stdout).toContain('Could not be read: 3')
    expect(run.stdout).toContain('key.md (a symbolic link)')
    expect(run.stdout).toContain('Start page index.md: no')
    expect(run.stdout).not.toContain('private-key')
  })

  it('never calls a folder it read nothing from clean', () => {
    expect(check({ 'photo.png': '' }, '--audit').code).toBe(2)
  })
})

describe('the templates', () => {
  it('keep the properties the checker asks for', () => {
    const templates = join(SKILL, 'templates')
    const bare = new Set(['AGENTS.md', 'CLAUDE.md', 'log.md'])
    for (const name of readdirSync(templates).filter((file) => file.endsWith('.md') && !bare.has(file))) {
      const text = readFileSync(join(templates, name), 'utf8')
      expect(text, name).toMatch(name === 'index.md' ? /^---\nokf_version: "0\.3"\n/ : /^---\ntype: \w+\ndescription: .+\n/)
    }
  })
})
