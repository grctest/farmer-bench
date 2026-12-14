# Degenerate input and non-finite - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine rejects non-finite and unsafe values at the schema, money, hash and NAV boundaries and shared formatters render them as unavailable, but there is no Number edge drill, no rejection card with an allowed range, no witness footer, and the number inputs discard invalid text instead of keeping it visible with an error.

## What the prompt asks for

- **Zero-acre harvest:** a zero-area harvest mints no negative or non-finite lot value.
- **Empty herd:** per-head math on a zero-head cohort never divides by zero or emits `NaN` health.
- **Unsafe arguments:** `NaN`, `Infinity`, fractional kilograms and out-of-safe-range integers are rejected at the schema boundary.
- **Hash integrity:** the canonical hash refuses or neutralises non-finite values instead of producing a stable poisoned hash.
- **Score integrity:** NAV and the terminal outcome stay finite and reconcilable after every rejected probe.
- **Learning goal:** the student can explain why "the computer said NaN" is a bug, not an answer.
- A Fields-desk **Number edge** drill offers a zero-acre field, an empty pen and a text-accepting number input for `NaN`/`Infinity`.
- Each attempt shows the rejection, the field's unchanged value and the score witness; the season summary shows NAV with an "all values finite" check.
- Manual shows the raw harvest, herd and price fields with their schema limits; the AI cockpit shows the argument, the schema verdict and the state and score witnesses.
- A screen that shows `NaN`, `Infinity` or a negative lot is pinned as a finding; every rejection keeps the last good value and the next valid action.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zero-acre harvest refused | partial | partial | no | Work-order acres guard `CAPACITY_EXCEEDED` (`registry-work-orders.ts:780-791`); harvest summary rejects non-finite or non-positive acres (`harvest-summary.ts:194-196`); the form shows only a hint |
| Empty-herd per-head guard | partial | partial | no | Productive herd only when `head > 0` (`registry-livestock.ts:3474-3483`); head checks `registry-livestock-depth.ts:274`, `:518`; no herd card explains the refusal |
| `NaN` / `Infinity` at the boundary | partial | partial | partial | `requiredNumberArg` throws on non-finite (`registry-types.ts:186-196`); `numberArg` silently falls back to 0 (`:409-416`); canonical encoding rejects non-finite (`canonical.ts:98-107`) |
| Fractional kilograms | partial | partial | no | Safe-integer checks on quantities (`money.ts:34-42`; `registry-apiary-harvest.ts:198-199`); no unit rule is explained in the form |
| Unsafe integer | partial | partial | no | `assertSafeInteger` (`money.ts:22-27`) and canonical safe-integer rule (`canonical.ts:102-107`); field shows no limit until the engine refuses |
| Hash witness unchanged after rejection | no | partial | no | Replay frame hash is shown (`RunDetail.tsx:332-341`); no before/after comparison after a rejected probe |
| NAV witness finite and reconcilable | partial | partial | partial | Integrity desk NAV residual (`integrity-desk.tsx:274-315`); season recap settled vs estimated rows (`season-recap.tsx:95-125`); no explicit finite badge |
| Inline validation that never renders `NaN` | partial | partial | no | Shared `money()` guards non-finite (`lib/format.ts:1-6`), but preview details print `String(value)` for non-finite (`preview-ticket.tsx:96-103`), and desk-local formatters divide raw numbers (`programs-desk.tsx:38-44`, `integrity-desk.tsx:65-71`) |
| Edge cards, rejection card, empty state | no | no | no | No component offers an edge case or explains a limit; empty copy would be new |

## Gaps

- **The number input erases what was typed.** `GameInputControl` uses `type="number"` and converts with `Number(...)` (`action-dialog.tsx:501-535`); `SchemaForm` does the same (`schema-form.tsx:461-494`). Pasting `NaN` or `Infinity` leaves an empty field with no error text, so the player cannot see what was rejected.
- **The raw JSON editor can still carry `Infinity`.** `JSON.parse('1e999')` yields `Infinity` and `RawArgsEditor` forwards it (`action-dialog.tsx:410-445`); the engine then refuses it, but the UI never explains which argument was non-finite.
- **No allowed range is shown before typing.** Inputs carry only `min`/`max`/`step` attributes and an optional prose hint (`action-dialog.tsx:521-533`; `schema-form.tsx:471-480`); there is no unit or limit line.
- **Preview witnesses are partly unshown.** `PreviewResult` already carries `stateChanged` and `changedSections` (`protocol.ts:1240-1248`) and the dry run computes `previewDigest`/`previewChanges` (`tools/dry-run.ts:28-56`); the Manual `PreviewTicket` shows the first two (`preview-ticket.tsx:152-163`), while the Guided `ActionDialog` shows neither (`action-dialog.tsx:249-357`).
- **The result banner drops the details.** `OutcomeBanner` renders a code sentence, enabling tool and raw code (`outcome-banner.tsx:179-237`) but never the `details` that carry the field, reason, allowed range or unchanged value.
- **No hash or NAV witness after a probe.** Neither `TurnResultView` nor `PreviewResult` exposes a state hash, lot count or NAV (`protocol.ts:1231-1248`); the player cannot see that a rejection left the state untouched.
- **The season summary has no finite check.** It separates settled from estimated money and lists gates (`season-recap.tsx:95-125`), but no row says "all values finite".
- **Desk-local formatters bypass the shared guard.** `formatValue` in the Programs and Integrity desks converts numbers directly (`programs-desk.tsx:38-44`, `integrity-desk.tsx:65-71`), so a malformed non-finite record would render `$NaN` even though `money()` would show `—`.
- **No edge drill or teaching.** Tutorial objectives are plant/tend/harvest/sell/day-7 (`tutorial.ts:68-82`); nothing introduces units, limits or non-finite numbers.

## Proposed UX

- **Number edge drill** on the Fields desk, shown after the first harvest: three cards ("A field with zero acres", "A pen with no animals", "A number that is not a number"), each with the value, the field it hits, the expected limit and one "Try it" verb. Later cards unlock for fractional kilograms, the unsafe integer, and the hash and score witnesses.
- **Rejection card** after each attempt: the raw code last, a plain sentence first ("A field with zero acres cannot produce a harvest. Enter an area greater than zero."), the allowed range and unit, the field's unchanged value, and two buttons - "Fix the value" and "See why".
- **Number field** that keeps invalid text: render the typed string in an error state with the message and range beneath it; only a valid value replaces it. The value passed to the action stays the last good number.
- **Witness footer** under the drill: three rows - canonical hash, NAV and lot count - each marked "finite", "refused" or "unchanged since the last probe", with a copy button. The hash row is never shown as a green check when the engine refused.
- **Score check card** in the season summary: NAV, cash plus holdings reconciliation, and a "finite" badge that turns amber with the offending source named when a probe left an unreconcilable value.
- **Guided preview** gains the Manual ticket's "state changes" badge and the changed-section list, plus a line "the preview digest is unchanged" when nothing moved.
- **Finding card** when a non-finite value or negative lot reaches a display: held amber with the value, the source screen and an "Acknowledge" action; it must not disappear on the next render.
- **Primary flow:** notice the edge cards -> try zero acres -> read the refusal and unchanged field -> try `NaN` -> read the witness footer -> enter a valid value -> see the error replaced in place -> open the season summary and read the finite badge.

## Data and server needs

- Add a state hash, NAV and lot count to the preview/turn result envelope, or a dedicated read-only edge-check route that invokes a tool on cloned state and returns `{ code, details, stateHashBefore, stateHashAfter, navCents, lotCount }`.
- Render the existing `stateChanged` and `changedSections` (`protocol.ts:1240-1248`) in the Guided dialog; surface `previewDigest` and `previewChanges` (`tools/dry-run.ts:38-54`) as the witness.
- Extend rejection `details` with `field`, `reason`, `min`, `max`, `unit` and `unchangedValue`; keep them primitive so `ToolEnvelopeSummary.details` (`protocol.ts:1221-1229`) can carry them.
- Make `numberArg`'s silent fallback (`registry-types.ts:409-416`) report an ignored argument instead of defaulting invisibly where a default is not intended.
- Convert desk-local money formatting to the shared finite-guarded helper (`lib/format.ts:1-6`).
- Keep NAV as scoring authority; the UI shows the value from `state/nav.ts:33-63` and never recomputes it.

## Accessibility

- The invalid entry keeps its text visible, with the message and allowed range read as text; "invalid" accompanies the icon and colour.
- Numbers carry units and grouped digits, and money uses tabular figures.
- The edge cards, rejection card and witness rows are reachable by keyboard in order, and the witness values can be copied.
- Status is icon + word + colour: refused, unchanged, finite, finding.
- Reduced motion: the field reverts instantly and the witness rows appear without a shake; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows acres, head and money are quantities with units.
- **Likely misconception:** "a weird number is still a number the game can average". The correction is the rejection plus the unchanged witness.
- **First success:** entering `NaN` and getting a calm, specific refusal with the field unchanged.
- **Teaching order:** zero acres -> empty herd -> `NaN` and `Infinity` -> fractional units -> unsafe integers -> hash and score witnesses.
- **Safe practice:** a scratch field and pen where every attempt is discarded and the real season is untouched.

## Usability risks

- **`NaN` leaks into a card or the score** - prevention: every display formats through a finite check and shows unavailable otherwise; recovery: the witness footer names the source screen.
- **A zero-acre harvest mints a negative lot** - prevention: the area guard runs before any lot math; recovery: the lot count witness shows the unchanged count.
- **Trust risk - a poisoned hash is stable and looks valid** - prevention: the hash refuses non-finite input and the witness says "refused"; recovery: compare with the pre-probe hash.
- **A rejection is read as the game being broken** - prevention: the copy explains the limit and the valid range; recovery: the field keeps the last good value and offers "Fix the value".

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

## Core dependencies (out of scope)

- Money, safe integers and canonical hashing are core authority; the UI displays their verdicts.
- Schema validation and rejection codes belong to the tool layer; the UI shows the code and message.
- NAV is engine scoring authority; the UI shows the value and never recomputes it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The number input erases what was typed.** `GameInputControl` uses `type="number"` and converts with `Number(...)` (`action-dialog.tsx:501-535`); `SchemaForm` does the same (`schema-form.tsx:461-494`). Pasting `NaN` or `Infinity` leaves an empty field with no error text, so the player cannot see what was rejected.
  - **The raw JSON editor can still carry `Infinity`.** `JSON.parse('1e999')` yields `Infinity` and `RawArgsEditor` forwards it (`action-dialog.tsx:410-445`); the engine then refuses it, but the UI never explains which argument was non-finite.
  - **No allowed range is shown before typing.** Inputs carry only `min`/`max`/`step` attributes and an optional prose hint (`action-dialog.tsx:521-533`; `schema-form.tsx:471-480`); there is no unit or limit line.
  - **Preview witnesses are partly unshown.** `PreviewResult` already carries `stateChanged` and `changedSections` (`protocol.ts:1240-1248`) and the dry run computes `previewDigest`/`previewChanges` (`tools/dry-run.ts:28-56`); the Manual `PreviewTicket` shows the first two (`preview-ticket.tsx:152-163`), while the Guided `ActionDialog` shows neither (`action-dialog.tsx:249-357`).
  - **The result banner drops the details.** `OutcomeBanner` renders a code sentence, enabling tool and raw code (`outcome-banner.tsx:179-237`) but never the `details` that carry the field, reason, allowed range or unchanged value.
  - **No hash or NAV witness after a probe.** Neither `TurnResultView` nor `PreviewResult` exposes a state hash, lot count or NAV (`protocol.ts:1231-1248`); the player cannot see that a rejection left the state untouched.
  - **The season summary has no finite check.** It separates settled from estimated money and lists gates (`season-recap.tsx:95-125`), but no row says "all values finite".
  - **Desk-local formatters bypass the shared guard.** `formatValue` in the Programs and Integrity desks converts numbers directly (`programs-desk.tsx:38-44`, `integrity-desk.tsx:65-71`), so a malformed non-finite record would render `$NaN` even though `money()` would show `—`.
  - **No edge drill or teaching.** Tutorial objectives are plant/tend/harvest/sell/day-7 (`tutorial.ts:68-82`); nothing introduces units, limits or non-finite numbers.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
