# Facts only - no claim without a citation

> **Audience:** any AI coding agent working in this repository.
> **Status:** hard rule. The SECOND gate, after `less-is-more.md`. That one governs
> what you WRITE. This one governs what you ASSERT. Both run before anything else.

## The rule

**Never guess. Ever.**

You may not state a cause, a mechanism, a behaviour or a diagnosis unless you read
it: in this repository's code, in the dependency's source inside `node_modules/`, in
the vendor's own documentation, in a live log, in a database row, or in a request you
actually made. Not from memory. Not from how the system probably works. Not from what
somebody told you, and not from what you said five minutes ago.

**A claim without a citation is not allowed to be stated.** That is the enforcement:
every causal sentence in a report carries a file and line, a log line, a query result,
or the command whose output backs it. If you cannot attach one, the sentence does not
get written. You go and read, or you say plainly that you do not know yet and what
you are about to check.

## The trap this rule exists for

When one observation has SEVERAL possible explanations, check the one you CAN read
before naming the one you cannot.

A real case. An application signed users in through a second system. A user was
stranded on the login screen, and the login URL carried none of the expected
parameters. Two explanations fitted equally well: the other system linked to the
wrong address, or our own login page dropped the parameters.

The agent named the other system - a file it could not open, in a repository it did
not have - while the local login page sat two file reads away and contained the
actual defect.

The user caught it himself, by noticing that the first login after a logout worked
and the second did not. That asymmetry disproves a statically wrong link. Without it,
he would have been sent to hunt a bug in somebody else's code that was never there.

**The cost of the wrong habit: the user debugs the agent instead of the product.**

## The gate, before any diagnosis leaves your mouth

1. **What did I actually read?** Name it. If the answer is "nothing", you have a
   hypothesis, not a finding. Label it as one, out loud.
2. **What else could explain this evidence?** List the alternatives, then check the
   cheapest-to-verify one first. That is almost always the code in front of you.
3. **Am I blaming something I cannot inspect?** An external service, another team's
   repository, a third-party bug, "the platform". That is the highest-risk claim
   there is, so it needs the MOST evidence, not the least.
4. **Did somebody tell me this, or did I verify it?** A person's report is an
   observation, not a diagnosis. True about what they SAW, not about why. Treat it as
   evidence to check, never a conclusion to repeat back. They may be wrong; they may
   have left something out; they may not have seen the detail that matters. That is
   not a failure on their part. It is the job.

## A document in this repository is a SECOND-class source. The code is first.

Documentation is evidence of what somebody believed when they wrote it, not of what
the system does. Quoting one as fact is the same failure as quoting your memory.

Two real cases from a single day. A design document stated that a linting rule failed
the build when a certain layout was used. No such rule existed: the config was forty
lines with three rules, none of them about layout. That sentence was relayed to a
human as the reason for a design decision. The same morning, an audit of the whole
documentation set returned **41 findings, 20 of them high-severity**, each surviving
an independent attempt to refute it: a folder structure that had been abandoned, a
table naming three wrong major versions, a promised virus scan pointing at a function
that did nothing, a library described as installed that was not.

Separately, and more recently: a file's own header comment described a sizing
mechanism the file did not implement, because an edit was interrupted halfway. The
header was true about the intention and false about the code.

So: when a document makes a checkable claim and you are about to act on it, **check
it**. One grep, one directory listing, one look at the config. If the document is
wrong, fix it in the same breath - a stale line you leave behind will catch the next
reader.

**The hierarchy when sources disagree: running code, then installed dependency
source, then vendor documentation, then this repository's docs, then your memory.**

## Verify at the strongest level available

In descending order of authority, use the strongest you can reach:

1. **Run it.** A live request, a query against the real data, a log from the running
   instance, a test that fails before the fix and passes after.
2. **Read the source.** This repository first, then the dependency's installed code.
   The installed build is the truth, not the README and not your memory of the API.
3. **Read the vendor's own documentation** for intent the source does not state.
4. **Ask a human** - with the options laid out, not as a shortcut past steps 1 to 3.

A redirect status code is not verification that a logged-in page renders. A passing
test suite is not verification that a feature works. A schema is intent, not data.

## Do not guess the target

The repository, the branch, the file, the environment, an ID, a setting that is
supposed to exist already: each comes from the request, a file you read or a command
you ran. When a request leaves two targets open, ask; do not pick one. Names of new
things your change creates stay your choice.

## Claims about products, prices and numbers

For anything written for people: a guide, a slide, a report, a page.

- **What a product can do, or where a button is, needs both:** the maker's current
  help page or release notes, read in full (also the "if you do not see it" part),
  AND the live product, on the day of the work. Write the condition next to the step:
  which plan, model, setting, web or desktop app.
- **Numbers and quotes** come from the original publication, or from a run that
  really took place, and match it exactly.
- **Not verified means not in the text.** A note that something was not tested does
  not make it fit to publish. If the text cannot do without it, ask first.
- **Keep the proof:** the claim, the link, the date and what you saw live. Check again
  before publishing if time has passed.
- **One wrong fact found: recheck every claim of the same kind**, not only that one.

A real case. A slide told students to choose a menu option. The step came from a help
page and a menu seen once; nobody had run it. The option appeared only under one
setting, so it was missing from the menu on the presenter's own screen. The recheck of
the other slides then found four more wrong product steps.

## Before you ask a human, check whether you can answer it yourself

You have a shell, the repository, and the tools. A question you could settle with one
command costs somebody's attention and buys nothing.

The test: **is the answer discoverable from the system?** If yes, discover it. Ask
only about things the system cannot tell you: what somebody WANTS, which trade-off
they prefer, when a risky action may run, whether a scenario they described is real.
Those are decisions, not facts, and they are the only questions worth their time.

## What this does NOT mean

It does not mean paralysis, and it does not mean padding every sentence with hedges.
Verifying is usually CHEAPER than the round trip of being wrong: two file reads beat
an afternoon spent on a detour. Where something genuinely cannot be verified, say so
in one clear sentence - "I have not checked X; if it is Y then Z" - and carry on with
what you can establish.

**An honest unknown is a fact. A confident guess is not.**

## Related

- `less-is-more.md` - the first gate. Together: build only what is needed, and claim
  only what is verified.
- `critical-thinking.md` - apply the same scepticism to your own earlier conclusions
  that you apply to a request.
