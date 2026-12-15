# UI2: Tool Dialog Lessons and the Gold Standard

> **Status:** living standard, meant to be revised with every new surface.
> **Audience:** whoever builds FarmBench's player-facing UI next, human or agent.
> **Scope:** the guided tool dialogs, the chooser wizards, the shop and the plan tray. This is not a simulation-design document. It is the operational memory of the dialog work.

This document answers three questions in order: **what wasn't good**, **how we made it good**, and **how we stay good**. It sits beside [`theories/game-ux-theory.md`](game-ux-theory.md), which decides *what the player needs to understand*, and [`theories/juice-theory.md`](juice-theory.md), which decides *how it feels*.

## Table of contents

- [0. How to use this document](#0-how-to-use-this-document)
- [1. Executive summary: the twelve rules](#1-executive-summary-the-twelve-rules)
- [2. What wasn't good](#2-what-wasnt-good)
- [3. How we made it good](#3-how-we-made-it-good)
- [4. The constitution: twenty standards](#4-the-constitution-twenty-standards)
- [5. Teaching without lecturing](#5-teaching-without-lecturing)
- [6. Game feel without noise](#6-game-feel-without-noise)
- [7. Accessibility, input and mobile](#7-accessibility-input-and-mobile)
- [8. How to stay good: quality gates](#8-how-to-stay-good-quality-gates)
- [9. Definition of done for one dialog](#9-definition-of-done-for-one-dialog)
- [10. Metrics to watch](#10-metrics-to-watch)
- [11. The anti-pattern blacklist](#11-the-anti-pattern-blacklist)
- [12. Honest remaining gaps and the road ahead](#12-honest-remaining-gaps-and-the-road-ahead)
- [Appendix A: the final report card](#appendix-a-the-final-report-card)
- [Appendix B: anatomy of a gold-standard dialog](#appendix-b-anatomy-of-a-gold-standard-dialog)
- [Appendix C: the test map](#appendix-c-the-test-map)
- [Appendix D: changelog](#appendix-d-changelog)

---

## 0. How to use this document

1. **Before building a dialog:** read [§4](#4-the-constitution-twenty-standards) and copy the structure in [Appendix B](#appendix-b-anatomy-of-a-gold-standard-dialog).
2. **Before calling it done:** run [§9](#9-definition-of-done-for-one-dialog) and the gates in [§8](#8-how-to-stay-good-quality-gates).
3. **When reviewing someone else's dialog:** check it against [§11](#11-the-anti-pattern-blacklist) first; most regressions are one of those.
4. **When the product grows:** add a lesson here only if it changes a rule or a gate. This is a standards document, not a diary.

A note on evidence: every claim about "what works" in this document comes from the code, the tests or a rendered dialog. Where we only have an opinion, it says so. Earlier audit rounds made claims that a later pass had to correct (an `assignees` multi-select that was still a text list, for example); the standard that came out of that is **never claim a UX behavior without a test that names it**.

---

## 1. Executive summary: the twelve rules

1. **Never show raw JSON for a tool argument.** If the engine expects structure, deconstruct it into named fields and reassemble it on submit.
2. **Every field is the most specific control that fits.** Dropdown for a known set, entity picker for a farm id, number with bounds for a quantity, slider when a bounded number benefits from one, checkbox for a flag, tag input for a list.
3. **Never ask for an id you can list.** If the farm already knows the herds, workers, lots, tickets or structures, offer them with a human label and the context that makes the choice obvious.
4. **A dialog must never be blank.** Field-less is allowed only for a true one-click action, and then the dialog says exactly what the click does.
5. **Defaults are decisions, not accidents.** Pick the first *usable* option, prefill a sensible quantity, derive a rate, and mark anything that is only an estimate.
6. **Bound every number, label every unit.** Minimum, maximum, step, whole-number rules, and a unit chip.
7. **Show the current state next to the choice.** How many you have, how much this costs, what cash is left, what is already in transit.
8. **The deal is visible before the commitment.** Cost, round, cash before and after, and the one consequence that matters.
9. **Teach one thing per action, in at most two visible sentences.** Detail lives behind "More".
10. **Every action ends in a receipt.** Outcome, money lines, the lesson, and a way to do another.
11. **One shell everywhere.** A chooser wizard, a guided chore and a specialist tool must feel like the same product.
12. **Prove it in a browser.** A dialog is not done until a screenshot, an axe scan and an interaction test agree.

---

## 2. What wasn't good

The audit covered the 516 registered tools, the 14 chooser wizards, the shop, the plan tray and the manual schema form. The findings clustered into thirteen failures.

### 2.1 The dialog was a form, not a chore
Flat stack of fields, no actor, no place, no cost picture, no personality. A farming game should feel like doing a chore, not filing an administrative form.

### 2.2 JSON was the only editor for many tools
The guided dialog offered an `Expert: extra arguments (JSON)` textarea, and dozens of actions had nothing else. Worse, a misplaced JSX attribute rendered the literal text `preview=` in the dialog. This was the single largest UX defect.

### 2.3 The schema knew everything and the dialog knew nothing
Every tool's provider schema carries the same shared argument vocabulary (often ~500 properties), with no required keys and no descriptions. The dialog rendered either nothing or an alphabetical wall. There was no per-action knowledge of which arguments matter.

### 2.4 Aliases rendered twice
`crop`, `cropId` and `crop_id`; `machineId` and `machine_id`; `beneficialId` and `beneficial_id`. Two fields for one decision invite contradictory input.

### 2.5 Raw text where a picker existed
Ids were free-text even when the farm already published the entities: herds, fields, machines, workers, lots, products, positions, tickets, structures.

### 2.6 No bounds, units or defaults
Numbers accepted negatives, fractions where whole units were required, and values beyond engine bands. Units were absent from labels. Defaults came from the schema only, which usually meant none.

### 2.7 Optional fields were treated as required
Planting demanded a variety, a population factor and a depth before Review. The user learned to fill noise to proceed.

```ts
// the old shape: every extra was required
extraInputs: ['machine_id', 'operator', 'crop_id', 'seed_units', 'variety', ...]
```

### 2.8 Unavailable options were indistinguishable
An injured worker, an off-shift hand and a rested one looked the same, and the first alphabetical option was the default even when disabled.

### 2.9 No indication of stock, cost or cash
Order supplies showed no quantity field, no stock on hand, no unit price and no total. The same was true for most purchases.

### 2.10 No receipt
Confirming closed the dialog. The result arrived elsewhere as a toast and a journal line. The `lastResult` section inside the dialog was effectively dead code.

### 2.11 Plans lost the detail
The plan tray listed "Order supplies" with no product, quantity or cost. A queued plan was a row of labels.

### 2.12 The surface was split
Fourteen chooser wizards used `ActionWizard` without the new shell, chips, validation summary or next-step language.

### 2.13 The proof was thin
Dialog tests asserted static markup only. There was no interaction test, no screenshot, no axe scan, no mobile overflow check.

### 2.14 Quick note on severity
The most severe were 2.2, 2.3, 2.5 and 2.9 (a player could not complete the action correctly). The rest were severe to the *experience* but not to task completion.

---

## 3. How we made it good

Each fix is paired with the test that keeps it fixed.

| What was wrong | What changed | What keeps it fixed |
|---|---|---|
| JSON-only editor | Removed from `ActionDialog`; nested objects deconstructed (`stopRule.windKphMax`) and reassembled on plan | Matrix test renders every guided dialog and asserts no `textarea` and no "Expert" text |
| Blank dialogs | Curated required fields for ~60 actions; the rest are true one-click and say so | Empty-dialog audit over the real registry: 6 left, all no-argument |
| Shared-vocabulary wall | Curated `EXTRA_FIELDS` + `HINT_TABLE`; specialist dialogs split primary fields from a searchable "More arguments" picker grouped by intent | Unit tests + the matrix smoke test |
| Alias duplicates | Argument-family normalization; one representative per family | Family-uniqueness assertion in the matrix test |
| Raw ids | Entity option sources for fields, herds, machines, workers, products, lots, positions, sessions, tickets, structures, ponds, species, equipment, and records by kind; entity-kind matching for qualified ids (`donorHerdId` → herd) | Entity-option tests and the dialog render test |
| No bounds/units | min/max/step/integer from schema or curation, unit chips, steppers, sliders, live dollar readout, clamping on blur | `inputValueError` unit tests and interaction tests |
| Required noise | Required vs optional curated per action; optional fields collapse under "More options" | Schema-alternative audit: every required alternative is enforced by a non-optional field |
| Invisible disabled options | Availability groups (Available/Tired/Off shift/Off today/Unavailable), disabled options, reasons listed under the control | Worker-option unit test |
| No stock/cost context | Summary lines: on hand, incoming, unit price, estimated cost, cash after, delivery; supply shocks; tank level; acres; market quote | Order-dialog render test and summary tests |
| No receipt | Receipt stage in-dialog: seal, monogram, outcome banners, money lines, flavor, lesson, "Do another" | Interaction test drives Review → Do it → receipt → Do another |
| Plan detail | Plan entries carry a human detail string; tray renders it | Plan tests |
| Split surface | `ChoreWizard` shell; all 14 wizards migrated | `chore-wizard.test.tsx` asserts every `*wizard*.tsx` uses the shell and none uses `ActionWizard`; `wizard-smoke.test.tsx` renders all 14 |
| Thin proof | Interaction suite, Playwright harness, screenshot baselines, axe scans, mobile overflow check | 36 browser tests across 3 projects; 27 committed baselines |

### 3.1 The architectural lesson

The root cause of most defects was **one shared schema pretending to describe 500 different tools**. The fix was not a bigger form; it was a thin layer of *tool-specific intent* on top of the generic schema:

- `argFamily` answers "are these the same decision?"
- `entityKindFor` answers "what farm entity is this id about?"
- `EXTRA_FIELDS` answers "which arguments does this action actually need?"
- `HINT_TABLE` answers "how should this field behave and read?"
- `choiceIssues` answers "is this combination legal?"
- `actionSummaryLines` answers "what does this deal look like?"

Keep that separation. When a new tool needs a better form, add intent metadata; do not fork the dialog.

---

## 4. The constitution: twenty standards

Each standard states the rule, why it exists, and how to tell it is met.

### S1. No raw JSON input, ever
The player never edits a JSON blob to use a tool. Objects become child fields; arrays become multi-selects or tag inputs; unsupported shapes are not offered rather than dumped as text.
**Met when:** no `textarea` appears in any rendered tool dialog and no "JSON" label is offered as an input mode.

### S2. Every id that exists on the farm is a picker
If the entity is in the served context, the field is a select or a datalist. Free text for an id is the last resort, and then it says why.
**Met when:** a rich-context audit leaves only free-form text (notes, labels, unit names) as text.

### S3. One decision, one field
Aliases collapse. A user cannot see `crop` and `crop_id` as two different questions.
**Met when:** argument families are unique within a dialog.

### S4. The most specific control wins
Select over text, number over numeric text, slider for a bounded number, checkbox for a flag, multi-select for a set, tag input for a list.
**Met when:** every untyped argument that names a number renders a number control, and every enum renders a select.

### S5. Every number is bounded and unit-labelled
Minimum, maximum, step, integer rule, and a unit. Clamp on blur; explain on error.
**Met when:** a negative or out-of-band entry cannot reach Review without a visible explanation.

### S6. Defaults are best guesses, not blanks
First usable option, sensible quantity, derived seed units, full tank, starter head count. A default is a decision the game is willing to defend.
**Met when:** a fresh dialog can be reviewed without typing anything, for every action that has a safe default.

### S7. Current state sits next to the choice
How many you have, how many are coming, what it costs, what cash remains, what is already in the tank. The player should not have to open another screen to make the decision.
**Met when:** the summary block answers "have / buying / cost / after" for every purchase.

### S8. The deal is visible before the commitment
Cash before → after, round cost, and the one consequence that matters (withdrawal, quarantine, pH, tank temperature). Estimates are labelled as estimates.
**Met when:** every mutating dialog shows either a money line or an explicit "No cash moves".

### S9. Unavailable is visible and explained
Disabled options stay in the list, grouped, with the reason written out. Defaults skip them.
**Met when:** no default is a disabled option, and every disabled group has a visible reason.

### S10. Required means required; optional stays out of the way
Only genuinely required fields block Review. Optional fields collapse under "More options" and are omitted when blank.
**Met when:** the schema-alternative audit shows every required alternative enforced by a non-optional field.

### S11. Errors are local, specific and actionable
The message appears at the field, names the rule, and the server's field error maps back to the control.
**Met when:** a server `VALIDATION_ERROR` with a field lands on that field and offers "Back to the form".

### S12. One dialog teaches one thing
A short hint, a why, and a caution at most. More than two visible guidance sentences is a failure.
**Met when:** the visible guidance budget test passes.

### S13. Every action ends in a receipt
The outcome, the money, the lesson and the next step stay on screen until dismissed. No action should vanish into a toast.
**Met when:** the receipt stage is reachable in an interaction test and shows the seal and the result line.

### S14. One shell everywhere
Guided chores, chooser wizards and specialist tools share the header, chips, sections, sticky footer and honesty language.
**Met when:** a wizard test fails if a `*wizard*.tsx` bypasses `ChoreWizard`.

### S15. Accessible by construction
Labelled dialog, named controls, focus on the first field, Escape with a discard guard, live receipt, keyboard-removable chips, 44 px touch targets, safe-area padding.
**Met when:** the accessibility matrix passes for every guided dialog and axe reports no serious/critical violations.

### S16. Mobile is the default width test
360 px, bottom sheet, sticky actions, no horizontal overflow.
**Met when:** the 360 px overflow check passes for representative dialogs.

### S17. Honesty over decoration
No invented prices, no fake precision, no "settled" before settlement. The engine's numbers are the only numbers. Estimations are marked.
**Met when:** every derived value has a source in the served context.

### S18. Irreversible is named twice
A risk chip in the header and an explicit acknowledgement before Review.
**Met when:** an irreversible action cannot reach Review without the checkbox.

### S19. Round cost is always visible
Every action that consumes a round says so, with how many rounds remain.
**Met when:** the header chip appears in every mutating dialog.

### S20. The farmer's voice, not the engineer's
Plain words first; tool names and codes only where they help an expert. Errors explain the farm, not the schema.
**Met when:** a first-time player can read the dialog aloud and still know what to do.

---

## 5. Teaching without lecturing

The educational goal is real but subordinate to flow. The model we settled on:

**One action, one idea, three short lines at most.**

- **Farm tip:** the practical move ("Check the label, wind and harvest interval before spraying").
- **Why:** the reason ("A timely pass protects yield before damage is visible").
- **Watch out:** the common mistake ("Every treatment starts a withdrawal window that blocks sales").

Rules:
- Never show a paragraph. One sentence per line, no line longer than a phone width can read comfortably.
- Show teaching *while interacting* (header tip) and *after doing* (receipt lesson). Do not front-load a lecture before the player has acted.
- Use the glossary as the escape hatch: a chip like `? refuge` opens the definition on demand.
- A lesson must be true for the action, not generic. If there is nothing specific to say, say nothing.
- Prefer the engine's semantics over advice: if the game does not publish a reason, do not invent one.

The lesson table lives in `action-fields.ts` (`LESSONS`, `lessonFor`). Add an entry only when the sentence survives the question: *would an experienced farmer nod and a new player learn something?*

---

## 6. Game feel without noise

The dialog is the main interaction surface; it should feel like a game, not an admin panel, without becoming a slot machine.

**The ladder we use**
1. **Identity:** verb icon and color, domain chip, risk chip, round chip.
2. **Clarity:** sections, units, defaults, live summary.
3. **Delight:** receipt seal, monogram, flavor line, `fb-rise`.
4. **Ceremony:** milestone burst, achievement, season recap (existing systems).

**Rules**
- Celebrate the *settlement*, not the keystroke. Motion belongs on the receipt, not on every field.
- Respect reduced motion. Animation is an enhancement; the information must survive without it.
- No sound unless the player opts in. (Sound is deliberately out of scope right now.)
- Art should be vector and in-house: a hand-built seal beats a mismatched stock illustration. Emoji are a last resort, not a style.
- One flavor line. Personality is seasoning, not the meal.

---

## 7. Accessibility, input and mobile

These are not a checklist at the end; they are the shape of the component.

- **Dialog semantics:** `role="dialog"`, `aria-modal`, `aria-labelledby` to the title, `aria-describedby` to the description.
- **Focus:** move to the first real field, not the Close button. Trap focus. Return focus when the dialog closes.
- **Keyboard:** Escape closes, with a discard guard when dirty. Cmd/Ctrl+Enter confirms. Enter commits tag input. Backspace removes the last tag. Arrow keys work in native selects.
- **Announcements:** the receipt and validation summary are live regions. Errors use `role="alert"`.
- **Names:** every control has an accessible name. Disabled options keep their reason in text, not only in a tooltip.
- **Contrast:** muted hint text must meet AA; the 10 px uppercase chips are decorative and never the only carrier of meaning.
- **Touch:** 44 px targets on small screens, safe-area padding, no hover-only information.
- **Color is never alone:** status uses words plus color, and icons are decorative with text beside them.

---

## 8. How to stay good: quality gates

A change to a tool dialog is done only when all of these agree.

### 8.1 Automated gates

| Gate | Command | What it protects |
|---|---|---|
| Unit + interaction | `bun test` | Behavior, stage machine, drafts, summaries, worker options |
| Guided matrix | `bun test tests/action-catalog-matrix.test.ts` | Every guided dialog renders, no JSON, labelled dialog, named controls, required alternatives represented |
| Wizard matrix | `bun test tests/wizard-smoke.test.tsx` | All 14 chooser wizards share the shell and have no input traps |
| Types | `astro check` / `tsc` | Prop and data contracts |
| Lint | `biome check` | Style and dead code |
| Browser proof | `bun run e2e:dialogs` | Screenshots, axe, keyboard, mobile overflow, receipt |
| Build | `bun run build` | The real thing still ships |

### 8.2 The browser proof

- Harness: `/dev/dialog-harness?action=<id>&state=<default|filled|invalid>` renders a real `ActionDialog` on a synthetic context. It is dev-only.
- Matrix: 8 representative dialogs × desktop light, mobile light, desktop dark.
- Baselines are committed (`dialogs.e2e.ts-snapshots/*-linux.png`). They are platform-specific: regenerate in the same Linux container, or run in the pinned Docker image.
- Axe must report zero serious/critical violations. Overflow at 360 px must be false.
- Keep the dialog suite's output folders separate from the dashboard e2e suite (`test-results-dialogs`, `playwright-report-dialogs`) so two suites can run in one workspace.

### 8.3 Drift controls

- The curated tables (`EXTRA_FIELDS`, `HINT_TABLE`, `LESSONS`) are hand-maintained. Whenever the server schema changes, re-run the matrix and the registry-based audits.
- The next safety net is a generated handler-read manifest: a test that fails when a handler reads an argument that is neither represented in the dialog nor explicitly waived.
- `docs/reference/tools/*.json` is the committed provider reference; treat it as the schema fixture for matrix tests.

### 8.4 Review checklist (five questions)

1. Can the player complete this without typing an id or reading JSON?
2. Does the dialog show the current state and the deal before commitment?
3. Is the teaching at most two visible sentences, and is it true for this action?
4. Would a keyboard-only user and a 360 px screen get the same information?
5. Is there a test that would fail if this regressed?

If any answer is no, it is not done.

---

## 9. Definition of done for one dialog

A dialog ships when:

- [ ] It has a verb icon, title, domain/risk/round chips and a description.
- [ ] Every input is the most specific control, bounded, unit-labelled and defaulted where safe.
- [ ] Every entity id is a picker or a documented free-text exception.
- [ ] Aliases are collapsed; engine-owned read-only arguments are hidden.
- [ ] Required fields are truly required; optional fields are collapsed.
- [ ] The summary shows current state, cost and cash after (or says no cash moves).
- [ ] The deal block and the irreversible acknowledgement (when applicable) are present.
- [ ] Errors are local, and server field errors map back.
- [ ] The receipt stage exists and is announced.
- [ ] A 360 px render has no horizontal overflow.
- [ ] Axe is clean for serious/critical issues.
- [ ] There is an interaction test for the stage machine and at least a static render test for the dialog.
- [ ] A screenshot baseline exists if the dialog is in the harness matrix.

---

## 10. Metrics to watch

Vanity metrics are easy here. Prefer these:

- **Fields before Review** on guided chores: target ≤ 5 required fields.
- **Dialogs with a deal line**: target 100%.
- **Dialogs with a raw text id**: target 0 in a rich context.
- **Axe serious/critical violations**: target 0.
- **Screenshot diffs per change**: expected only for intentional visual changes.
- **Time to first valid action** for a new player: target ≤ 60 s.
- **Action errors per 100 turns** per action: the engine refusals the UI should have prevented.
- **Optional-field usage**: if nobody ever opens "More options", either the defaults are good or the section is noise.
- **Abandonment** per dialog (opened, never confirmed) once telemetry exists.

A good dialog is boring in the metrics: few errors, few abandoned forms, few fields, no surprises.

---

## 11. The anti-pattern blacklist

Never ship these in the player-facing tool UI:

1. **JSON as an input mode.** Especially as the only mode.
2. **A literal attribute leaking into the DOM** (`preview=`). JSX mistakes are visible; render tests catch them.
3. **Raw id text when the list exists.**
4. **Two fields for one decision** (`crop` and `crop_id`).
5. **Unlabelled or unbounded numbers.**
6. **Optional fields enforced as required.**
7. **A disabled option with an invisible reason.**
8. **A default that is disabled or invalid.**
9. **Invented prices, invented defaults, or fake precision.**
10. **"Settled" before settlement.**
11. **A wall of text in the dialog body.**
12. **Animation that ignores reduced motion.**
13. **Emoji as the only iconography.**
14. **Hover-only information.**
15. **A read-only tool that looks like it mutates the farm** (or vice versa).
16. **Closing the dialog on confirm and hiding the receipt elsewhere.**
17. **A chooser wizard that silently commits** (the wizards prepare; the form commits).
18. **A plan entry without its arguments.**
19. **A dialog that cannot be completed with a keyboard.**
20. **A UX claim without a test.**

---

## 12. Honest remaining gaps and the road ahead

The dialog surface is in a good place. It is not yet award-ripe.

- **Bespoke dashboards.** The 14 wizards share the shell, but their internal fields are still a mix of native inputs. Adopting shared `WizardField`/`WizardNumber` controls is the next consistency pass.
- **Handler-read manifest.** The curated tables can drift from what handlers actually read. Generate the manifest and fail a test on an unrepresented read.
- **Semantic argument groups.** The expert picker groups by a name heuristic; registry-backed intent metadata would make it exact.
- **Counter depth.** Supplier standing, bulk tiers, substitutes and quote comparison are not yet in the order dialog (only stock, price, shocks, cash).
- **Celebration.** The seal, monogram and flavor line are in; a milestone moment and a richer receipt are still open.
- **Lesson coverage.** About two dozen actions have a curated lesson. The rest fall back to a hint or nothing. Cover the top 60 and add a coverage test.
- **Sound.** Deliberately out.
- **i18n.** English-only, en-US formatting. Accepted for now; the hard-coded strings will make it a large job later.
- **Manual mode.** The schema form is structured now, but it is still the expert surface, not a guided one. That is the intended split.

The next ambitious milestone is the "jury pass": a scripted first hour, a full keyboard-only run, the screenshot matrix at every width, and a final copy polish in the light farmer voice.

---

## Appendix A: the final report card

Grades after two implementation passes and the Playwright proof. A+ means award-jury ready.

| Aspect | Grade | Note |
|---|---|---|
| No raw JSON in tool dialogs | A | Gone from guided and manual forms |
| Field completeness (guided) | A− | Curated + schema-required; handler-read proof pending |
| Alias hygiene | A | One field per family |
| Input variety | A− | Select, search-select, multi-select, tag, number, stepper, slider, checkbox, datalist |
| Farm-state options | A− | Broad; a few ids still free text |
| Worker picker | A− | Grouped, disabled reasons, default skips disabled |
| Bounds and validation | A− | Cross-field and server-mapped; pattern/maxLength pending |
| Smart defaults | B+ | Good where curated; many rates still blank |
| Context on fields | B+ | Strong for entities; suppliers and prices thin |
| Hand-holding | A− | Hint, example, blank behavior, unit, default, lesson |
| Progressive disclosure | A− | Sections, options, intent-grouped arguments |
| Cost transparency | B | Six actions plus amount lines and shocks; not universal |
| Review and preview | A− | Dry run, digest, tickets, back-to-fix |
| Outcome feedback | A− | In-dialog receipt, seal, live region, lesson |
| Error recovery | A− | Local + server mapping; per-code next action pending |
| Educational value | B+ | Lessons for the core chores; coverage incomplete |
| Fun / game feel | B | Icons, colors, seal, monogram, flavor; no ceremony yet |
| Visual hierarchy | B+ | Clear sections; still text-dense |
| Consistency | A− | 14 wizards share the shell; manual mode is intentionally different |
| Accessibility | A− | Named, labelled, keyboard-tested, axe-clean in harness; contrast pass pending |
| Mobile | A− | Bottom sheet, sticky actions, 44 px, safe area, overflow test |
| Performance | A− | ~55 ms to build 516 actions |
| Interaction tests | A− | Stage, validation, receipt, discard guard |
| Matrix tests | A | Every guided dialog rendered and checked |
| Visual regression | A− | 27 baselines across 3 projects; Linux-specific |
| Discoverability | B+ | Tool index totals + guided filter; 200-row cap |
| Honesty / trust | A− | No invented numbers; read-only args hidden |
| Beginner friendliness | B+ | Guided flows are gentle; specialists dense |
| Expert ceiling | B+ | No JSON, but guided dialogs hide uncurated args |
| Safety | A− | Risk chip, irreversible ack, round cost |
| Undo / repeat | B+ | Drafts, Do another, plan tray; no post-commit undo |
| Empty states | A− | One-click actions explain themselves |
| i18n | D | English-only (accepted) |
| Sound | F | None (accepted) |
| Character / personality | C+ | One flavor line; no portraits or voices |
| Award readiness | B+ | Coherent and tested; not yet a moment people remember |

**Overall: A− (≈92) for the shared guided dialog, B+ (≈88) for the whole tool surface.**

---

## Appendix B: anatomy of a gold-standard dialog

```
┌────────────────────────────────────────────────────────────┐
│ [icon] Order supplies                         [Close]      │
│ inputs · Spends cash or time · Uses 1 round · 3 left        │
│ Buy seed, feed, or other inputs.                           │
│ Farm tip: Inputs arrive next morning...                    │
│ Why: ...   Watch out: ...          [? glossary chip]       │
│ How this works ▸                                           │
├────────────────────────────────────────────────────────────┤
│ 1. Details   2. Review                                     │
│                                                            │
│ WHERE                                                      │
│  [Field F-001 · 40 ac · corn · vegetative        ▾]        │
│                                                            │
│ WHAT YOU NEED                                              │
│  Product *            [Corn seed (seed-corn)     ▾]        │
│    $0.02/seeds · on farm 120 seeds                         │
│  Quantity *  [−] [      25 ] [+]   (seeds)                 │
│    [1] [10] [25] [50] [100]                                │
│    Whole units ...            Default: 1                  │
│                                                            │
│ THE DEAL                                                   │
│  Product        Corn seed                                  │
│  Unit price     $0.02/seeds                                │
│  Already on farm 120 seeds · 30 arriving day 4             │
│  Cost for 25    $0.50 est.                                 │
│  Cash after     $1,249.50 est.                              │
│  Delivery       next morning after ordering                │
│                                                            │
│ More options (3) ▸        More arguments (12) ▸            │
├────────────────────────────────────────────────────────────┤
│ [Review]                          (sticky footer)          │
└────────────────────────────────────────────────────────────┘
```

Review:

```
│ Receipt · Corn seed · Quantity: 25                        │
│ [seal: Settled]                                           │
│ [monogram]  Done · The supplier has it on the truck...     │
│ Cost $0.50   Quantity 25                                  │
│ Farm tip: ...   You just learned: ...                     │
│ [Do another]                              [Done]          │
```

---

## Appendix C: the test map

| Layer | File | Proves |
|---|---|---|
| Catalog | `tests/game-actions.test.ts` | Input derivation, targets, plans, fixed verbs |
| Guidance | `tests/action-guidance.test.ts` | Lessons are short, intent groups, summaries, shocks, cash lines |
| Dialog render | `tests/action-dialog.test.tsx` | Product/quantity context, worker groups, irreversible ack, nested objects, numeric fallback |
| Dialog interaction | `tests/action-dialog-interaction.test.tsx` | Review/Back, validation blocking, receipt, Do another, discard guard |
| Full matrix | `tests/action-catalog-matrix.test.ts` | Every guided dialog against the committed tool reference |
| Wizards | `tests/chore-wizard.test.tsx`, `tests/wizard-smoke.test.tsx` | Shared shell, all 14 render, no JSON traps, named controls |
| Drafts | `tests/drafts.test.ts` | Round-trip, per-action keys, corruption, quota safety |
| Browser | `e2e-dialogs/dialogs.e2e.ts` | Screenshots, axe, receipt, invalid blocking, focus/Escape, 360 px overflow |

---

## Appendix D: changelog

- **v1 (this document).** Compiled after the two dialog implementation passes, the 14-wizard migration and the Playwright proof. Supersedes the verbal report cards that preceded it; where they disagreed, this document and the tests win.
