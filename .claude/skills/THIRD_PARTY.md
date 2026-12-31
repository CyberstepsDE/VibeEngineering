# Third-party skills

Skills in this folder that other people wrote. The rest are this repository's own.

## From mattpocock/skills

The skills below are copied unchanged from [mattpocock/skills](https://github.com/mattpocock/skills) at commit `b0618bc436ad893b3c5e84e55fba86586d34a404` (2026-10-08), under the MIT License reproduced at the end of this file.

| Skill | Upstream path |
| --- | --- |
| `codebase-design` | `skills/engineering/codebase-design/` |
| `diagnosing-bugs` | `skills/engineering/diagnosing-bugs/` |
| `domain-modeling` | `skills/engineering/domain-modeling/` |
| `grill-with-docs` | `skills/engineering/grill-with-docs/` |
| `improve-codebase-architecture` | `skills/engineering/improve-codebase-architecture/` |
| `grilling` | `skills/productivity/grilling/` |

To update one, copy the folder again from a newer commit and change the commit above. Local changes belong in this repository's own rules or skills, not in these copies, so an update never overwrites them.

One exception: `diagnosing-bugs` is copied without upstream's
`scripts/hitl-loop.template.sh`, and two lines of its `SKILL.md` (step 10 and the
"Agent-runnable" criterion) say to guide the person step by step in the chat
instead. That script had the person paste answers into their own terminal, and
pasted text could run as commands in their shell: a multi-line paste, a paste
without a final Enter and a Ctrl-D each did, in a real terminal or by the
terminal's rules. Text pasted into the chat is only data. Re-apply this after an
update.

## From other authors

| Skill | Source | License |
| --- | --- | --- |
| `humanizer` | [blader/humanizer](https://github.com/blader/humanizer) at commit `225a6f39ac85f76ee48dbad772ea4abe4ed6c9d8` | MIT, `humanizer/LICENSE` |
| `skill-shaper` | [overment/skills](https://github.com/overment/skills), `skills/skill-shaper/`, at commit `2f86972fdd6a74121534845d9b48c6b0b2be8179` | MIT, `skill-shaper/LICENSE` |
| `superdesign` | [superdesigndev/superdesign-skill](https://github.com/superdesigndev/superdesign-skill), `skills/superdesign/`, at commit `f9f05cd988c247dce6c072eaf9ac6b162f2ffc4b` | MIT, `superdesign/LICENSE` |

All three are copied unchanged, the license file next to each. The rule above holds for them
too: update by copying again, never by editing the copy.

## Know before you use: superdesign is an outside service

The skill runs the newest `@superdesign/cli` from npm each time (`npx --yes
...@latest`), needs a login at superdesign.dev, and sends the files and images it works
with there; an uploaded image gets a public address. Its pin covers the instructions
here, not that program. The copy tells the agent to put the person's own words into a shell
command (`--user-request "..."`). The shell runs a `$(...)` inside such text, for example in a
pasted brief, and the option is optional: leave it out, and put titles and prompts in single quotes (`AGENTS.md` sections 2 and 6). Ask before sending a client's files or anything not public, and
use `/original-web-design` when nothing may leave the machine.

## Know before you use: the architecture report loads remote scripts

`improve-codebase-architecture` writes its report as an HTML file in the temp
folder and opens it in the browser. The page loads Tailwind from
`cdn.tailwindcss.com` and Mermaid 11 from `cdn.jsdelivr.net` (Mermaid in `loose`
mode), and it holds your project's file names and architecture notes. Whoever
controls either CDN could read that page, and so could hostile text in your own
repository, such as a file name or a note the agent writes into the page without
escaping it (Mermaid's loose mode also renders HTML inside diagrams). It holds
no secrets unless you put them there; use the skill knowingly. The copy stays
unchanged, as above.

## License of the mattpocock/skills copies

```text
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
