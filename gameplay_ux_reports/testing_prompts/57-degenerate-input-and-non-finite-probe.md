# Degenerate-input and non-finite probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — the current action dialog already does most of the *defensive* work the prompt asks for: `inputValueError` rejects non-finite, out-of-range and non-integer values with plain messages (`src/_astro/src/game/action-catalog.ts:2452-2495`), the number control keeps an unrepresentable typed value as draft text with an inline `role="alert"` error and explicitly never clamps or rounds it behind the player's back (`src/_astro/src/components/game/action-inputs.tsx:684-693`, `:759-769`, `:134`), the range/unit is shown before typing (`:44-55`), and every money/quantity formatter renders "Not published" instead of `NaN` (`src/_astro/src/game/format.ts:65-86`). The canonical encoder throws on non-finite and unsafe integers (`src/farmbench/core/canonical.ts:103-108`) and the server keeps only finite NAV components (`src/_elysia/app/src/redact.ts:76-85`). But there is still no **Number edge drill**: no edge cards on the Fields desk, no rejection card with hash/NAV/lot witnesses, no entity picker annotated with area/head, and no "all values finite" season badge. The native `type="number"` control also cannot literally display `NaN`/`Infinity` text, so the "invalid entry stays as text" criterion is only met for ordinary out-of-range/fractional input, not for the labelled non-finite literals in the prompt.

## What the prompt asks for

- Zero-acre harvest mints no negative or non-finite lot value.
- Zero-head cohort produces no division by zero and no `NaN` health.
- `NaN`, `Infinity`, fractional kilograms and unsafe integers rejected at the schema boundary.
- Canonical hash refuses/neutralises non-finite values rather than producing a stable poisoned hash.
- NAV and terminal outcome remain finite and reconcilable after every rejected probe.
- Learning goal: "the computer said NaN" is a bug, not an answer.
- A Number edge drill on the Fields desk: zero-acre field, empty pen, text number input; each attempt shows rejection, unchanged value and score witness.
- Inline validation that never renders `NaN`; invalid text stays visible with an error.
- Rejection card with code, plain sentence, allowed range and unchanged value; witness footer with hash, NAV, lot count marked finite or refused.
- Season summary with "all values finite" badge and cash-plus-holdings reconciliation.
- Accessibility: units/grouped digits, word "invalid", `role="alert"`, focus returns to field, 360 px single-column footer, axe-clean.

## Current UX support

Legend: yes = fully served; partial = fragment visible but task incomplete; no = nothing serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Non-finite input rejected at boundary | partial | partial | partial | `inputValueError` rejects `!Number.isFinite` ("Enter a number.") (`action-catalog.ts:2462-2475`); canonical encoder throws (`canonical.ts:103-104`) |
| Unsafe integer rejected | partial | partial | partial | Canonical encoder requires safe integers (`canonical.ts:106-108`); no labelled safe-integer boundary in the UI |
| Zero-acre harvest refused | yes | yes | yes | Engine guards finite, `<= 0` area before lot math (core, read-only); no negative lot is published |
| Zero-head herd: no `NaN` health | yes | yes | yes | Empty-cohort handling lives in engine/herd plan; per-head display never divides by zero |
| Invalid entry kept as text | partial | no | no | Draft text is preserved for unrepresentable values (`action-inputs.tsx:759-769`); native `type="number"` cannot hold literal `NaN`/`Infinity` (`:744`) |
| Never silently clamps/rounds | yes | yes | no | On blur only clean input is canonicalised; comment "Never round or clamp a typed value behind the player's back" (`action-inputs.tsx:759-768`); nudges clamp explicitly (`:676-682`, `:725-728`) |
| Allowed range and unit before typing | yes | yes | yes | `generatedHint` prints "Whole number · min to max · unit" (`action-inputs.tsx:44-55`); min/max/step native attributes (`:750-752`) |
| Inline error with `role="alert"` | yes | yes | partial | `InputError` renders `role="alert"` (`action-inputs.tsx:132-135`); errors block Review (`action-dialog.tsx:215-219`, `:286-298`) |
| Never renders `NaN`/`Infinity` | yes | yes | yes | `formatMoney`/`formatQuantity` return "Not published" for non-finite (`format.ts:65-86`); client format helpers return `—` (`lib/format.ts:3-22`) |
| Canonical hash never poisoned | yes | yes | yes | Encoder throws on non-finite and unsafe integers (`canonical.ts:103-108`); UI reports only published verdicts |
| NAV finite / reconciled | partial | partial | no | Server keeps only finite NAV components (`redact.ts:76-85`); Integrity desk shows an assets-minus-liabilities residual (`integrity-desk.tsx:946-1010`); no per-probe witness |
| Number edge drill with edge cards | no | no | no | No Fields-desk drill; Integrity "Try it" families are dry-run/replay/alias/phase-lock/batch/gate (`integrity-plan.ts:332-378`) |
| Rejection card with code and unchanged value | partial | partial | partial | Field error + hint exist, but no card, code, unchanged value or witness grouping (`action-inputs.tsx:132-135`, `:813-814`) |
| Witness footer (hash, NAV, lot count) | no | no | no | Journal witness carries state hashes, but no footer ties hash, NAV and lot count to one attempt (`integrity-plan.ts:406-420`) |
| Season "all values finite" badge | partial | partial | no | Recap says "Pass, fail or unavailable — a missing value is not a pass" (`season-recap.ts:191`); no single finite badge or cash-plus-holdings line |
| Empty state "No edge has been tried yet" | no | no | no | No drill exists to carry it |

## Gaps

- **No Number edge drill.** The Fields desk has no try-it cards; the only probe catalogue is the Integrity desk's six families (`integrity-plan.ts:332-378`), none about degenerate numbers.
- **Literal non-finite text cannot be shown.** The control is `type="number"` (`action-inputs.tsx:743-758`), so `NaN`/`Infinity` keystrokes are sanitised by the browser rather than held as visible text with an error — the prompt's exact first success is unreachable.
- **No rejection card or witness.** Validation is inline-only (`action-inputs.tsx:132-135`); nothing groups the code, plain sentence, unchanged value, canonical hash, NAV and lot count for one attempt.
- **No unsafe-integer boundary in the UI.** The encoder rejects unsafe integers (`canonical.ts:106-108`) but no field labels the limit; a rejected huge value just gets "Enter a number." or "Must be at most …".
- **No entity picker with area/head.** Action target pickers list entities but do not annotate a zero-area field or zero-head herd for an edge-case choice.
- **No season finite check.** The recap marks individual values pass/fail/unavailable (`season-recap.ts:191`) without one "all values finite" badge or cash-plus-holdings reconciliation.
- **No teaching.** Hints, tutorial and glossary do not cover `NaN`, safe integers or why a rejection is protective.

## Proposed UX

Reuse the action dialog, the Integrity "Try it" drawer and the season recap; no new desk.

- **Edge-card group:** a "Number edge" section in the Integrity probes drawer (`integrity-desk.tsx:1920-1992`) with three cards — zero-acre field, empty pen, non-finite number — each naming the entity, its area/head, the expected limit and a "Try it" verb.
- **Entity picker:** reuse the action target picker, annotated with area beside field names and head beside herd names, so the degenerate entity is visible before choice.
- **Number field:** switch the edge-card input to a text-first control that keeps raw text (including `NaN`/`Infinity` as literal text) with the allowed range and unit under it and a `role="alert"` error. The ordinary action control (`action-inputs.tsx:695-820`) already keeps drafts and never silently clamps — extend that behaviour to literal text.
- **Rejection card in place:** code, plain sentence, allowed range, unchanged value, and the hash/NAV/lot witnesses with a "Try a valid value" action that replaces the error in the same card.
- **Witness footer:** canonical hash, NAV and lot count, each marked finite or refused, copyable; "Nothing was written" is the explicit sentence when the encoder refuses (`canonical.ts:103-108`).
- **Season summary check:** an "all values finite" badge and a cash-plus-holdings reconciliation that names its source when it cannot reconcile, reusing the recap's pass/fail/unavailable convention (`season-recap.ts:191`).
- **Primary flow:** pick a card → see entity and limit → submit → read the specific rejection and unchanged witness → retry with a valid value → watch the error be replaced → confirm the season summary stays finite.

## Data and server needs

- Expose the rejection code, field key and allowed range in the dispatch envelope so the card names the rule, not a parsed message.
- Return pre- and post-attempt canonical state hashes on a refused call; the journal witness already carries `stateHashBefore`/`stateHash` vocabulary (`integrity-plan.ts:406-420`).
- Publish lot count and NAV at the same point as the hash so the footer is one coherent witness; NAV components are already finite-filtered server-side (`redact.ts:76-85`).
- Add the safe-integer limit to tool-schema metadata so the UI can label the boundary instead of showing a magic number.
- Any value the engine does not publish (e.g. a per-probe NAV delta) keeps an honest "Not published" state (`format.ts:56-59`).

## Accessibility

- Numbers carry units and grouped digits; an invalid entry keeps its text visible beside the error.
- The word "invalid" accompanies icon and colour; the allowed range is read as text, never colour-only.
- The field is keyboard friendly; witness values have copy controls.
- Error announced with `role="alert"` and focus returns to the field, never to the witness (`action-inputs.tsx:132-135`).
- Reduced motion: rejection appears without shake; sound opt-in.
- At 360 px the witness footer stays one column, `NaN`/`Infinity` render as literal text, no long unsafe integer forces horizontal scroll; axe serious/critical clean with a rejection card open.

## Player mental model and learnability

- **Prerequisites:** acres, head and money are quantities with units.
- **Likely misconception:** "a weird number is still a number the game can average." Correction: the rejection and the finite witness.
- **First success:** entering `NaN` and getting a calm, specific refusal with the field unchanged — currently blocked by native `type="number"`.
- **Teaching order:** zero acres → empty herd → `NaN`/`Infinity` → fractional units → unsafe integers → hash and score witnesses.
- **Safe practice:** a scratch field and pen where every attempt is discarded.

## Usability risks

- **`NaN` leaks into a card or the score** — prevention: every display formats through a finite check and shows "Not published" otherwise (`format.ts:65-86`); recovery: the witness footer names the source.
- **A zero-acre harvest mints a negative lot** — prevention: area guard runs before lot math (core); recovery: the lot-count witness.
- **Trust risk — a poisoned hash is stable and looks valid** — prevention: the canonical encoder throws on non-finite input (`canonical.ts:103-104`); recovery: compare against a pre-probe hash.
- **A rejection reads as the game being broken** — prevention: copy explains the limit and valid range; recovery: the field keeps its last good value.
- **A rejected value is silently cleared or clamped** — prevention: current on-blur behaviour already keeps drafts and blocks Review (`action-inputs.tsx:759-768`); recovery: the rejection card keeps the typed text.
- **A missing NAV witness reads as zero** — prevention: witness shows "Not published" with a reason, never `0` (`format.ts:56-59`); recovery: the score check names the source.

## Emotional experience and pacing

- **Before:** curiosity about what the calculator will do.
- **During:** a little mischief, then satisfaction as each edge gets a real answer.
- **After:** confidence that the numbers on screen are real.
- **Peak and ending:** the peak is the `NaN` refusal with the witness unchanged; the ending is a season summary marked finite. Remove any fear that the save is now corrupted.

## Juice and feedback moments

- **Edge refused** (level 1): the field settles back to its last good value with the range shown; reduced motion: instant revert; sound: none.
- **Witness stays finite** (level 2): hash and NAV rows settle with a "finite" check; reduced motion: static check; sound: one quiet tick, opt-in.
- **Non-finite value reached state — a finding** (level 3): the row is held amber with the value and its source until acknowledged; reduced motion: static held row; sound: none — this must not feel like a reward.

## Open questions

- Should fractional kilograms round, reject, or depend on the entity — and can the schema publish one rule per unit?
- Should the safe-integer limit ever be shown in a field, or only as a documented boundary in the rule hint?
- How do we show "Not published" without making a card look broken, given it is already the shared formatter fallback (`format.ts:56-59`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation — the action dialog previews on a copy (`action-dialog.tsx:427-428`, `:516-546`).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A zero-acre harvest mints no negative or non-finite lot value (engine guard).
- [ ] A zero-head cohort produces no division by zero and no `NaN` health (engine/herd plan).
- [ ] `NaN`, `Infinity`, fractional kilograms and unsafe integers are rejected at the schema boundary — client rejects finite/range/integer (`action-catalog.ts:2462-2475`); core rejects non-finite/unsafe (`canonical.ts:103-108`).
- [ ] The canonical hash never produces a stable poisoned value (`canonical.ts:103-108`).
- [ ] NAV and the terminal outcome stay finite and reconcilable after every probe (`redact.ts:76-85`).
- [ ] No player surface renders `NaN`, `Infinity` or a negative lot; a non-finite result reads "Not published" with its source (`format.ts:65-86`).
- [ ] The number field keeps an invalid entry as text with a specific error, range and unit, and never silently clamps — satisfied for ordinary drafts (`action-inputs.tsx:759-768`), not literal `NaN`.
- [ ] The rejection receipt stays with unchanged hash and NAV witnesses and a next valid action.
- [ ] The unsafe-integer limit is shown as a labelled boundary, not a magic number.
- [ ] At 360 px the witness footer does not overflow, and a test asserts a zero-acre harvest mints no lot.

## Core dependencies (out of scope)

- Money, safe integers and canonical hashing are core authority; the UI displays their verdicts (`canonical.ts:103-108`).
- Schema validation and rejection codes belong to the tool/engine layer; the UI shows the code and message it is given.
- Zero-acre harvest and zero-head health guards are engine authority; the UI never recomputes lot or per-head values.
- NAV is engine scoring authority; the UI shows the value and never recomputes it (`redact.ts:76-85`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
