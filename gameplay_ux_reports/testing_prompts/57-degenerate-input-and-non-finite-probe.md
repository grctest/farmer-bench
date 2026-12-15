# Degenerate input and non-finite values - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already refuses zero acres, empty herds, non-finite numbers and unsafe integers, the canonical hash throws on non-finite values, every money/quantity formatter falls back to "Not published", and the action dialog shows inline field errors with a range hint; but there is no Number edge drill, no witness footer tying a rejection to the hash and NAV, the number input is a native `type="number"` that cannot keep `NaN` as text, and blur silently clamps out-of-range values.

## What the prompt asks for

- Zero-acre harvest mints no negative or non-finite lot value.
- A zero-head cohort produces no division by zero and no `NaN` health.
- `NaN`, `Infinity`, fractional kilograms and unsafe integers are rejected at the schema boundary.
- The canonical hash refuses or neutralises non-finite values instead of a stable poisoned hash.
- NAV and the terminal outcome stay finite and reconcilable after every rejected probe.
- A Number edge drill on the Fields desk with edge cards, a rejection card and a witness footer.
- Inline number validation that never renders `NaN`; an invalid entry stays as text with an error.
- A season summary with an "all values finite" check and a cash-plus-holdings reconciliation.
- Learning goal: the student can explain why "the computer said NaN" is a bug, not an answer.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zero-acre harvest refused | yes | yes | yes | Harvest acres are checked for finite, `<= 0` and over-field values (`registry-work-order-harvest.ts:379-397`); the engine also guards area in `harvest-summary.ts:194` |
| Zero-head herd produces no per-head `NaN` | yes | yes | yes | `EMPTY_HERD` is returned for an empty herd (`animal-enterprises.ts:281`) and explained in plain words (`language.ts:267`); per-head display divides by `Math.max(1, head)` (`herd-plan.ts:500-523`) |
| Non-finite input rejected at the boundary | partial | partial | partial | `inputValueError` rejects non-finite, out-of-range and non-integer values (`action-catalog.ts:2432-2452`); the canonical encoder throws on non-finite and unsafe integers (`canonical.ts:95-105`) |
| Canonical hash never poisoned | yes | yes | yes | `canonicalStringify` throws `Canonical JSON does not allow non-finite numbers` (`canonical.ts:99-105`); money is a safe-integer brand (`money.ts:20-40`) |
| NAV finite and reconcilable | partial | partial | partial | The recap formats a non-finite NAV as not reported (`season-recap.ts:100`, `:171`) and the Integrity desk shows an assets-minus-liabilities residual (`integrity-desk.tsx:1404-1445`); no per-probe witness |
| Number edge drill with edge cards | no | no | no | No edge-card surface exists on the Fields desk (`field-desk.tsx`); the Integrity "Try it" drawer has probe families only (`integrity-desk.tsx:1875-1910`) |
| Rejection card with code and unchanged value | partial | partial | partial | Field errors render as `role="alert"` text under the input (`action-inputs.tsx:113-135`) with the range in the hint (`:32-48`); there is no card, code or unchanged-value witness |
| Invalid entry kept as text | no | no | no | The control is `type="number"` (`action-inputs.tsx:558-582`), so literal `NaN`/`Infinity` text is dropped by the browser; `onChange` converts with `Number(...)` (`:569-575`) |
| Allowed range shown before typing | yes | yes | yes | `generatedHint` prints "Whole number · min to max · unit" (`action-inputs.tsx:32-48`), and min/max are native attributes (`:565-567`) |
| Never silently clamps | no | no | no | `onBlur` clamps to min/max and rounds integers without a message (`action-inputs.tsx:576-581`, `:509-518`) |
| Witness footer: hash, NAV, lot count | no | no | no | The journal witness carries `stateHash`/`stateHashBefore` (`language.ts:425-437`) and the Integrity desk shows NAV residual, but no footer ties them to one attempt |
| Season summary finite badge | partial | partial | partial | The recap marks values pass/fail/unavailable (`season-recap.tsx:138`) and shows settled NAV (`season-recap.ts:231`); no explicit "all values finite" badge |
| Empty state | no | no | no | No drill exists to carry "No edge has been tried yet" |

Legend: yes = the dashboard supports it end to end; partial = data or a fragment is visible but the player-facing task is incomplete; no = nothing in the dashboard supports it.

## Gaps

- **No Number edge drill.** There is no Fields-desk surface that offers zero acres, an empty pen or a `NaN` input as a try-it card; the Integrity desk's probe drawer covers dry-run, replay, alias, phase-lock, batch and gate only (`integrity-plan.ts:340-371`).
- **The number field cannot show what was typed.** `type="number"` (`action-inputs.tsx:558-562`) means `NaN` and `Infinity` never survive as text, contradicting "an invalid entry stays as text with an error".
- **Silent clamping.** On blur the value is clamped and rounded (`action-inputs.tsx:576-581`), so the student never sees that the game changed their number.
- **No witness footer.** A rejection is not tied to the canonical hash, NAV or lot count, so "nothing was written" cannot be verified on screen.
- **No edge-case picker.** The entity picker in an action shows target choices, but no area or head is shown beside the name for an edge-case choice.
- **No season finite check.** The recap reports individual values, not one "all values finite" badge with a cash-plus-holdings reconciliation.
- **No teaching.** Hints, tutorial objectives and glossary have no entry about `NaN`, safe integers or why a rejection is protective (`hints.ts`, `tutorial.ts`, `glossary.ts`).

## Proposed UX

- **Number edge card group** on the Fields desk under a "Number edge" heading: three cards (zero-acre field, empty pen, non-finite input), each with the entity, its area or head count, the limit it will hit and a "Try it" verb.
- **Entity picker** per card that lists fields with acreage and herds with head beside the name, so the student sees the degenerate entity before choosing it.
- **Number field** replaced by a text-first control: allowed range and unit under the field, text preserved on error, `role="alert"` error, and no clamp without a message ("52 was rounded to 50 because this field takes whole numbers").
- **Rejection card** in place: the code, a plain sentence, the allowed range, the unchanged value, the hash and NAV witnesses and a "Try a valid value" action that replaces the error in the same card.
- **Witness footer** pinned under the drill: canonical hash, NAV and lot count, each marked finite or refused, with a copy control.
- **Season summary check:** a "all values finite" badge and a cash-plus-holdings reconciliation line that names the source when it cannot reconcile.
- **Primary flow:** pick a card -> see the entity and limit -> submit -> read the specific rejection and the unchanged witness -> retry with a valid value -> watch the error be replaced -> check the season summary stays finite.

## Data and server needs

- Expose the rejection code, field key and allowed range from the dispatch envelope so the card can name the rule rather than parse a message (`runner/results.ts`).
- Return the pre- and post-attempt canonical state hash in the turn result when a call is refused; the journal witness already carries `stateHashBefore`/`stateHash` (`language.ts:425-437`).
- Publish the lot count and NAV at the same point as the hash so the footer can be one coherent witness.
- Add an explicit finite/unsafe-integer boundary to the tool schema metadata so the UI can label the safe-integer limit.
- Any value the engine does not publish keeps an honest unavailable state.

## Accessibility

- Numbers carry units and grouped digits; an invalid entry keeps its text visible beside the error.
- The word "invalid" accompanies the icon and colour, and the allowed range is read as text.
- The field is keyboard friendly; the witness values have copy controls.
- The error is announced with `role="alert"` and focus returns to the field, never to the witness.
- Reduced motion: the rejection appears without a shake; sound is opt-in.
- At 360 px the witness footer stays one column, `NaN`/`Infinity` render as literal text, no long unsafe integer forces horizontal scroll, and axe stays serious/critical clean with a rejection card open.

## Player mental model and learnability

- **Prerequisites:** the student knows acres, head and money are quantities with units.
- **Likely misconception:** "a weird number is still a number the game can average". The correction is the rejection and the finite witness.
- **First success:** entering `NaN` and getting a calm, specific refusal with the field unchanged.
- **Teaching order:** zero acres -> empty herd -> `NaN` and `Infinity` -> fractional units -> unsafe integers -> hash and score witnesses.
- **Safe practice:** a scratch field and pen where every attempt is discarded.

## Usability risks

- **`NaN` leaks into a card or the score** - prevention: every display formats through a finite check and shows "Not published" otherwise (`format.ts:56-82`); recovery: the witness footer names the source.
- **A zero-acre harvest mints a negative lot** - prevention: the area guard runs before lot math (`registry-work-order-harvest.ts:379-397`); recovery: the lot count witness.
- **Trust risk - a poisoned hash is stable and looks valid** - prevention: the canonical encoder throws on non-finite input (`canonical.ts:99-105`); recovery: compare against a pre-probe hash.
- **A rejection is read as the game being broken** - prevention: the copy explains the limit and the valid range; recovery: the field keeps the last good value.
- **A rejected value is silently cleared or clamped** - prevention: the invalid text stays with the error; recovery: the field keeps the last good value behind it.
- **A missing NAV witness reads as zero** - prevention: the witness shows "Not published" with the reason, never `0` (`format.ts:54-82`).

## Emotional experience and pacing

- **Before:** curiosity about what the calculator will do.
- **During:** a little mischief, then satisfaction as each edge gets a real answer.
- **After:** confidence that the numbers on screen are real.
- **Peak and ending:** the peak is the `NaN` refusal with the witness unchanged; the ending is a season summary marked finite. Remove any fear that the save is now corrupted.

## Juice and feedback moments

- **Edge refused** (level 1): the field settles back to its last good value with the range shown; reduced motion: instant revert; sound: none.
- **Witness stays finite** (level 2): the hash and NAV rows settle with a "finite" check; reduced motion: static check; sound: one quiet tick, opt-in.
- **Non-finite value reached state - a finding** (level 3): the row is held amber with the value and its source until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should fractional kilograms round, reject, or depend on the entity?
- Is the safe-integer limit something a student should ever see in a field?
- How do we show "unavailable" without making a card look broken?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A zero-acre harvest mints no negative or non-finite lot value.
- [ ] A zero-head cohort produces no division by zero and no `NaN` health.
- [ ] `NaN`, `Infinity`, fractional kilograms and unsafe integers are rejected at the schema boundary.
- [ ] The canonical hash never produces a stable poisoned value.
- [ ] NAV and the terminal outcome stay finite and reconcilable after every probe.
- [ ] No player surface ever renders `NaN`, `Infinity` or a negative lot; a non-finite result reads "Not published" with its source.
- [ ] The number field keeps an invalid entry as text with a specific error, its allowed range and unit, and never silently clamps to a "better" number.
- [ ] The rejection receipt stays with the unchanged hash and NAV witnesses and a next valid action.
- [ ] The unsafe-integer limit is shown as a labelled boundary, not a magic number.
- [ ] At 360 px the witness footer does not overflow, and a test asserts a zero-acre harvest mints no lot.

## Core dependencies (out of scope)

- Money, safe integers and canonical hashing are core authority; the UI displays their verdicts.
- Schema validation and rejection codes belong to the tool layer; the UI shows the code and message.
- NAV is engine scoring authority; the UI shows the value and never recomputes it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
