# Degenerate-input and non-finite probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md`. Focus: the Guided Farm number-entry drill where a student feeds zero acres, an empty herd and non-finite values and checks that nothing poisons the state.

## Player fantasy

You are the farmer who types the impossible: a zero-acre field to harvest, a per-head price for a herd with no animals, a number that is not a number. The fantasy is *the farm refuses politely*: every edge gets a specific reason, no screen ever shows `NaN` or `Infinity`, and the season score stays a real amount of money.

## Goals

- **Zero-acre harvest:** a zero-area harvest does not mint a negative or non-finite lot value.
- **Empty herd:** per-head calculations on a zero-head cohort do not divide by zero or emit `NaN` health.
- **Unsafe arguments:** `NaN`, `Infinity`, fractional kilograms and out-of-safe-range integers are rejected at the schema boundary.
- **Hash integrity:** the canonical hash refuses or neutralises non-finite values instead of producing a stable poisoned hash.
- **Score integrity:** NAV and the terminal outcome remain finite and reconcilable after every rejected probe.
- **Learning goal:** the student can explain why "the computer said NaN" is a bug, not an answer.

## Where it appears

- **Guided Farm:** a **Number edge** drill on the Fields desk. It offers a zero-acre field, an empty pen, and a number input that accepts text like `NaN` or `Infinity`. Each attempt shows the rejection, the field's unchanged value and the score witness. The season summary shows NAV with an "all values finite" check.
- **Manual:** the harvest, herd and price forms with the raw numeric fields and their schema limits.
- **AI cockpit:** the job view shows the argument, the schema verdict and the state and score witnesses.

## Core loop

1. **Notice** the edge cases offered: zero area, zero head, a non-finite number.
2. **Choose** one and submit it through the normal form.
3. **Confirm** the attempt; the preview shows the limit the value violates.
4. **Read** the rejection: a specific code, the field unchanged, and the hash and NAV witnesses.
5. **Retry** with a valid value; a screen that shows `NaN`, `Infinity` or a negative lot is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Harvest a zero-acre field | Number edge | field, 0 acres | Refused; no lot value minted |
| Price an empty herd | Number edge | herd with 0 head | Refused; no per-head value |
| Enter `NaN` | Number field | `NaN` | Schema rejection with a code |
| Enter `Infinity` | Number field | `Infinity` | Schema rejection with a code |
| Enter fractional kilograms | Weight field | `1.5 kg` where integers are required | Rejected or rounded by an explicit rule |
| Enter an unsafe integer | Money field | `9007199254740993` | Rejected at the boundary |
| Check the hash | Witness footer | - | Hash finite or refused |
| Check NAV | Witness footer | - | Finite and reconcilable |
| Pick a field or herd for an edge case | Number edge | entity picker with area or head shown beside the name | The edge case uses that entity |
| Type into the number field | Number field | text accepted first, then parsed; the allowed range and unit are shown under it | An invalid entry stays as text with an error |

## Screens and panels

- **Edge cards:** one per case with the value, the field, the expected limit and a "try it" verb.
- **Rejection card:** the code, a plain sentence, the allowed range and the field's unchanged value.
- **Number field:** inline validation that never renders `NaN`; an invalid entry stays as text with an error.
- **Witness footer:** the canonical hash, NAV and lot count, each marked finite or refused.
- **Score check:** the season summary with a "finite" badge and the reconciliation of cash plus holdings.
- **Empty state:** "No edge has been tried yet. Pick one to see how the farm refuses it."

## Feedback and consequences

- **Before commitment:** the field shows its allowed range and unit before the student types.
- **After commitment:** a specific rejection and an unchanged witness; a valid entry replaces the error in place.
- **Warnings:** a value close to the safe-integer limit is amber with "this is the largest exact integer".
- **Never hide:** a non-finite value that reached state, a hash that changed after a rejection, or a NAV that cannot be reconciled.
- **The deal before commitment, in the student's words:** the preview says "zero acres will be refused because a harvest needs an area greater than zero", naming the rule rather than the code, before the submit.
- **Receipt in place:** the rejection card stays with the code, the plain sentence, the unchanged value, the hash and NAV witnesses and a "Try a valid value" action; a valid entry replaces the error in the same card.

## Progression and unlocks

- **New player:** the zero-acre field and the empty herd, both with plain-language reasons.
- **Mid game:** the non-finite and fractional inputs unlock.
- **Later:** the unsafe integer and the hash and score witnesses, where the student must decide whether a rejection protected the state or merely hid the error.

## Failure and recovery

- "A field with zero acres cannot produce a harvest. Enter an area greater than zero." -> field form.
- "This herd has no animals, so there is no per-head value to show." -> herd card.
- "`NaN` is not a number the farm can use. Enter a finite value." -> number field.
- "This amount is larger than the farm can count exactly. Enter a smaller value." -> money field.
- "The canonical hash refused a non-finite value. Nothing was written." -> witness footer.
- "NAV cannot be reconciled after this attempt. That is a finding." -> score check.
- Every rejection keeps the field's previous value and the next valid action.

## Workers and automation

A worker or automation that computes a per-head value uses the same guard as the player. The crew panel shows which task was skipped because its numbers were degenerate, and no work order is created from a non-finite quantity.

## Accessibility and comfort

- Numbers are shown with units and grouped digits, and an invalid entry keeps its text visible with an error message.
- The word "invalid" accompanies the icon and color, and the allowed range is read as text.
- The number field is keyboard friendly, and the witness values can be copied.
- Reduced motion: the rejection appears without shake; sound is opt-in.
- **Keyboard path:** edge card -> number field -> submit -> rejection card -> try a valid value; the error is announced with `role="alert"` and focus returns to the field, never to the witness.
- **Small screen and names:** at 360 px the witness footer stays a single column, `NaN`/`Infinity` render as literal text and not icons, no long unsafe integer forces horizontal scroll, and axe stays serious/critical clean with a rejection card open.

## Player mental model and learnability

- **Prerequisites:** the student knows acres, head and money are quantities with units.
- **Likely misconception:** "a weird number is still a number the game can average". The correction is the rejection and the finite witness.
- **First success:** entering `NaN` and getting a calm, specific refusal with the field unchanged.
- **Teaching order:** zero acres -> empty herd -> `NaN` and `Infinity` -> fractional units -> unsafe integers -> hash and score witnesses.
- **Safe practice:** a scratch field and pen where every attempt is discarded.

## Usability risks

- **`NaN` leaks into a card or the score** - prevention: every display formats through a finite check and shows "unavailable" otherwise; recovery: the witness footer names the source.
- **A zero-acre harvest mints a negative lot** - prevention: the area guard runs before any lot math; recovery: the lot count witness.
- **Trust risk - a poisoned hash is stable and looks valid** - prevention: the hash refuses non-finite input and the witness says so; recovery: compare against a pre-probe hash.
- **A rejection is read as the game being broken** - prevention: the copy explains the limit and the valid range; recovery: the field keeps the last good value.
- **A rejected value is silently cleared, so the student cannot see what they typed** - prevention: the invalid text stays in the field with the error; recovery: the field keeps the last good value behind it.
- **A missing NAV witness reads as zero** - prevention: the witness shows "unavailable" with the reason, never `0`; recovery: the score check names the source.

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
- [ ] No player surface ever renders `NaN`, `Infinity` or a negative lot; a non-finite result reads "unavailable" with its source.
- [ ] The number field keeps an invalid entry as text with a specific error, its allowed range and unit, and never silently clamps to a "better" number.
- [ ] The rejection receipt stays with the unchanged hash and NAV witnesses and a next valid action.
- [ ] The unsafe-integer limit is shown as a labelled boundary, not a magic number.
- [ ] At 360 px the witness footer does not overflow, and a test asserts a zero-acre harvest mints no lot.

## Core dependencies (out of scope)

- Money, safe integers and canonical hashing are core authority; the UI displays their verdicts.
- Schema validation and rejection codes belong to the tool layer; the UI shows the code and message.
- NAV is engine scoring authority; the UI shows the value and never recomputes it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
