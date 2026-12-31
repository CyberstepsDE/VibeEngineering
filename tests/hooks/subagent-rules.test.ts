// The SubagentStart hook must print valid JSON in the shape Claude Code reads
// (hookSpecificOutput.additionalContext), and settings.json must run it for
// every agent type: with a matcher, some subagents would miss the rules.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { posixShell } from './posix-shell.ts'

type Output = { hookSpecificOutput: { hookEventName: string; additionalContext: string } }
type Settings = { hooks: { SubagentStart: { matcher?: string; hooks: { command: string }[] }[] } }

it('gives every subagent the rules', () => {
  const printed = execFileSync(posixShell('sh'), ['.claude/hooks/subagent-rules.sh'], {
    input: '{"hook_event_name":"SubagentStart","agent_type":"Explore"}',
    encoding: 'utf8',
  })
  const { hookSpecificOutput } = JSON.parse(printed) as Output
  expect(hookSpecificOutput.hookEventName).toBe('SubagentStart')
  expect(hookSpecificOutput.additionalContext).toContain('docs/lessons.md')

  const settings = JSON.parse(readFileSync('.claude/settings.json', 'utf8')) as Settings
  const [entry] = settings.hooks.SubagentStart
  expect(entry?.matcher).toBeUndefined()
  expect(entry?.hooks[0]?.command).toContain('subagent-rules.sh')
})
