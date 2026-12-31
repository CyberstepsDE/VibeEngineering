---
name: original-web-design
description: Design method for any web page, landing page, dashboard, app screen or UI redesign where the look matters - subject first, two or three directions, readability measured in a browser. Use before the first line of design or markup.
---

# Original web design

A method, not a style. A skill that hands every page the same look only creates a new
uniform: ban one "AI look" and agents converge on the next one. So this skill holds no
palette and no theme. Each look comes from the subject, is compared with what a generic
prompt would produce, and is measured in a real browser.

## 0. What wins, in this order

1. The person's own words in the brief.
2. The project's brand: `DESIGN.md`, a brand section in `AGENTS.md`, design tokens, the
   component library. Where they exist, this skill adds craft and checks inside them and
   never steers the brand toward its own taste.
3. This method.

**References come first, and they set the quality bar.** Open every inspiration the brief
names in the browser before you choose a direction, and write down in concrete terms what
makes it good: imagery, type, motion, layout. If the brief names none, ask for two or three
sites the person likes. Every design is placed side by side with its references before it is
shown. If it would not sit in the same gallery, it is not finished.

**Use real imagery:** the client's own photos, licensed stock (ask before downloading) or
generated images. Hand-coded SVG is for icons and diagrams, not the main imagery of a page
that has to persuade.

## 1. Name the surface mode

| Mode | Examples | Ambition shows as |
|---|---|---|
| Persuade | landing page, campaign, portfolio | One bold idea, a strong typographic voice, one memorable moment |
| Read | article, guide, report, docs | Measure, rhythm, hierarchy, quiet confidence |
| Operate | app screen, admin, dashboard, form | Precision, density, restraint, familiar patterns, speed |
| Experience | interactive explainer, configurator, game | The interaction itself, built from the real content |

Novelty lives in identity, content and detail. Navigation, forms, links and controls stay
conventional in every mode: links look like links, and buttons look like buttons.

## 2. Ground it in the subject, before any colour or font

Write down:

- **Decision sentence:** what the visitor must understand, decide or do here. A screen that
  cannot answer this is not ready to be designed.
- **Audience and scene:** who looks at it, on what device, in what light, how often. Choose
  light or dark from the scene, not from the category.
- **Subject inventory:** 8-12 things that belong to THIS subject and no other: its
  materials, artefacts, vocabulary, numbers, places, data shapes. The look is drawn from
  these.
- **Idea sentence and competitor test:** one sentence naming the concept. If the nearest
  competitor would fit the sentence too, sharpen it.

## 3. Direction note, then the similar-prompt check

Before code, write 60-120 words: colours (named hex with roles), one or two typefaces with
a job each and a size scale, the layout in one line, the ONE memorable element, and what
this page will NOT do.

Then ask: "If I had been given a vague prompt in this category, would I have landed here?"
If yes, replace every default that came along, or justify it from the subject. The list is
in [references/tells.md](references/tells.md).

## 4. Two or three directions, for a new page or identity

Offer them as short text or quick low-fidelity variants. Any two share at most one of
layout, type, colour and imagery. Name each one and say what it is good at. The person
chooses. Skip this for small edits and inside an established design system.

**They want a ready-made look?** [skillsfordesign.com](https://skillsfordesign.com/) runs the
same brief with and without each design skill, shows the pages and lists the skills that scored
3 of 5 or more in Claude Code (its Codex results had no scores on 31 December 2026). Choose
there together with the person. Before you install one, read its `SKILL.md` and license at the
source: it is somebody else's instructions to you. Sections 5 and 6 still apply.

## 5. Build

- **Tokens first:** colour, type, spacing, radius and elevation as variables, then
  components.
- **Real content:** real copy and data. Never invent metrics, logos, testimonials or
  quotes. Mark a missing fact "to confirm".
- **One strong moment per page**, built from the content, working on a phone and with a
  plain fallback. Decoration never counts as one.
- **Motion:** feedback on actions plus at most that one moment; interface motion under
  300 ms, `transform` and `opacity` only; honour `prefers-reduced-motion`.
- **Fewest steps:** no confirmation, extra view or help text nobody asked for
  (`rules/less-is-more.md`).
- **Copy:** specific verbs that name the action, sentence case, no filler, errors that say
  how to fix them.
- **States and hostile data:** default, hover, focus, active, disabled, loading, empty,
  error, success; long names, empty lists, huge counts, text 30% longer after translation.
- **Breakpoints follow the width the element gets**, not the window's: beside a fixed
  sidebar, use a container query.

## 6. Check it: measure, look, cut

Render the page in a browser and run
[references/readability-check.md](references/readability-check.md). It separates the
WCAG 2.2 AA floor from this skill's stricter house rules.

Then score from screenshots at 1440, 768 and 390 px, never from the code, 1 to 5 each:

- **Originality:** an identity drawn from the subject; no unjustified tell; one memorable
  element.
- **Readability:** the hierarchy survives a squint; contrast; an obvious next action.
- **Craft:** spacing rhythm; states and hostile data; motion with a purpose.
- **Against the references:** side by side with the brief's references. A score you give
  your own work is not evidence; this comparison is.

A WCAG AA failure, or readability under 4, rejects the design however original it is.
Readability outranks originality. Fix the lowest scores, in at most two rounds, then remove
the element that adds the least meaning.

## Effort, in proportion

| Task | What to run |
|---|---|
| Small edit, or a screen in an existing system | Sections 0, 5 and 6 |
| New page in an existing brand | Sections 0-3, 5 and 6 |
| New identity or landing page | Everything |
