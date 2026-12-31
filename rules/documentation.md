# Documentation, decisions and lessons

> **Audience:** any AI agent working in this repository, and every subagent it starts.
> **Load this when:** you write or change a document, somebody decides something, you
> are corrected, or something went wrong or took much longer than it should.

## The rule

**Work is finished when it is written down.** The next session remembers nothing. What
stays only in the chat is lost, and will be decided again, differently.

| What happened | Where it goes | When |
| --- | --- | --- |
| A session's work | `WORK_LOG.md`, by `/save` | at the end of the session |
| A decision | `docs/adr/`, one file each | the moment it is made |
| A correction, a mistake, a detour, a trick that worked | `docs/lessons.md`, one line | right after the task it came from |
| A word with a special meaning here | `GLOSSARY.md` | when it is settled |
| How something works now | the one document that owns the topic | in the same change |

Create a file when it gets its first entry, not before.

## Writing a document

- **The conclusion first**, then what the reader needs to act, then the detail.
- **Explain what the code or the file cannot show:** the reason, the danger, the thing
  that looks wrong and is right. Do not retell what anyone can read there.
- **One fact, one home.** Link to it. A second copy will disagree with the first.
- **A stale document is worse than none**, because an agent follows it with full
  confidence. When you find a wrong line, fix it in the same change. When something is
  rejected, take it out of the active documents and keep the reason in the decision.
- **An instruction file is a map, not a library.** For each line in `AGENTS.md`, ask
  whether an agent would act differently without it. If not, remove it.
- **Give a rule its reason**, in half a sentence. Then it also covers the case nobody
  listed.

## Decisions

Write one down when a later session could otherwise suggest the rejected option again,
or when undoing it is expensive. `/domain-modeling` holds the format. Each one says what
was decided, by whom and when, why, what was rejected and why, and when to look at it
again.

- An agent decides small, reversible things itself and says so. A choice about product,
  money, data, or anything hard to undo belongs to the person; the agent prepares it.
- Never rewrite an old decision. Write a new one, and add only "superseded by" to the old.
- Never invent a reason for a decision you did not see made. Write "reason not known".

## Lessons, and getting better from them

One line in `docs/lessons.md`, newest first:

```markdown
- 2026-03-14 The date filter was fixed on one screen and stayed broken on two. Because: nobody searched for other callers. Seen: 1. Changed: nothing yet.
```

1. **Finish the task first**, then write the line. Do not hide a workaround and do not
   get sidetracked by it.
2. **Seen before?** Raise the count on the old line instead of adding a new one.
3. **At the second time, or at once when the damage cannot be undone, it becomes a
   change**, the strongest one that fits:
   - a check, a test or a hook, when one answer is always right;
   - a skill, when it is a procedure with judgment in it;
   - a line in `rules/`, when it is a principle;
   - nothing, with the reason, when the cure costs more than the problem.
4. **Propose the change to the person** before it goes into `rules/`, `AGENTS.md`, a
   hook or a skill. An agent does not quietly rewrite the rules it works under.
5. **Check that it worked.** The lesson closes when the problem stops coming back, not
   when the rule is written.
6. **Take something out.** Rules that only pile up bury the ones that matter. About once
   a month, read the lessons and the rules together: merge, delete, and look for a rule
   nobody needed since it was added.

## Rules that hold, and rules that only ask

A sentence in a document is a request. If breaking a rule does real damage, back it with
something that stops it: a permission, a hook, a CI check. Say honestly which kind each
rule is, as the table in `README.md` does. Test a new guard on three cases: one it must
stop, an ordinary one, and an innocent one that looks similar.

## Related

`facts-only.md` - a document is a second-class source. `working-with-agents.md` - how
subagents get these rules. `/save` writes the log, `/start` reads it back.
