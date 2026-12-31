// Fixtures for the checker behind /knowledge-base: one clean base that must pass
// and one of each defect it promises to find.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

const SCRIPT = join(process.cwd(), '.claude/skills/knowledge-base/scripts/check-kb.mjs')
const DECISION = '# Use one supplier\n\n- Status: accepted\n- Date: 2026-01-05\n- Source: owner, in conversation\n'
const made: string[] = []

function check(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'kb-'))
  made.push(root)
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), text)
  }
  const run = spawnSync(process.execPath, [SCRIPT, root], { encoding: 'utf8' })
  return { code: run.status, out: run.stdout + run.stderr }
}

afterEach(() => {
  for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('check-kb', () => {
  it('accepts a linked base: spaces, folders, anchors, web links, code and the inbox', () => {
    const result = check({
      'README.md':
        '[Clients](areas/clients/) [Offer](<areas/our offer (2026).md>) [Again](areas/our%20offer%20(2026).md#price)\n' +
        '[Decisions](decisions/README.md) [Web](https://example.com) `[not](a-link.md)`\n\n```\n[nor](this.md)\n```\n',
      'AGENTS.md': 'rules',
      'areas/clients/README.md': '[home](../../README.md)',
      'areas/our offer (2026).md': 'text',
      'decisions/README.md': '[1](0001-supplier.md)',
      'decisions/0001-supplier.md': DECISION,
      'inbox/raw.md': '[anything](nowhere.md)',
    })
    expect(result.out).toContain('0 problems')
    expect(result.code).toBe(0)
  })

  it('names a broken link', () => {
    const result = check({ 'README.md': '[gone](areas/gone.md)' })
    expect(result.out).toContain('broken link: README.md -> areas/gone.md')
    expect(result.code).toBe(1)
  })

  it('names a note nothing leads to, even when it links out itself', () => {
    const result = check({ 'README.md': 'start', 'areas/lost.md': '[home](../README.md)' })
    expect(result.out).toContain('no path from README.md: areas/lost.md')
    expect(result.code).toBe(1)
  })

  it('names a decision without its source', () => {
    const result = check({
      'README.md': '[d](decisions/0001-supplier.md)',
      'decisions/0001-supplier.md': DECISION.replace(/- Source.*\n/, '- Source:\n'),
    })
    expect(result.out).toContain('decision without "Source": decisions/0001-supplier.md')
    expect(result.code).toBe(1)
  })

  it('says when there is no start page', () => {
    expect(check({ 'note.md': 'x' }).code).toBe(2)
  })
})
