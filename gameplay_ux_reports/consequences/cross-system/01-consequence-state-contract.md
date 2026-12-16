# Consequence state contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/01-consequence-state-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the farm already exposes records, a journal with inbox/alerts/deadlines/notices, a chain map, settlement reconciliation and a year-boundary carryover, but there is no single consequence record that ties cause, basis, timeline, spread, recovery and settlement together, and per-value basis chips are almost entirely missing.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/01-consequence-state-contract.e2e.ts` · 11 expected · 5 unexpected · 0 flaky · 255 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every record names its cause, severity, affected ids, clock and basis | gap holds | gap: the record page is a generic field dump of raw camelCase keys and values - no cause, severity, clock or basis summary sits on it; EntityRecordView has no per-field basis and the projection caps fields at 14 [assertion: Error: expect(locator).toBeVisible() failed] |
| Persisted state, notices and advisory projections are visually distinct | gap holds | gap: basis chips exist only on desk KPI headers - the records directory is one undifferentiated list, so a persisted record, a notice and an advisory projection look alike [assertion: Error: expect(locator).toBeVisible() failed] |
| A retried action shows an "already settled" receipt and never posts twice | UNEXPECTED FAIL | Error: the replay did not advance the clock again · expect(received).toBe(expected) // Object.is equality · Expected: "afternoon" · Received: "evening" (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--ee721-eipt-and-never-posts-twice-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--ee721-eipt-and-never-posts-twice-/error-context.md) |
| A record survives the year boundary and shows exactly what carried | gap holds | gap: the first-year carryover section is empty and it flattens the carryover into generic rows, so no record page shows which consequence carried - gate 5 confirms the fields themselves persist [assertion: Error: expect(locator).toBeVisible() failed] |
| No field displays a UI-invented number; unavailable values are stated honestly | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Covenant headroom') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Covenant headroom') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--24c0b-values-are-stated-honestly-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--24c0b-values-are-stated-honestly-/error-context.md) |
| The same record id and value appear on every desk and in the cockpit | gap holds | gap: the record id home_place_40 is not repeated with one value on another desk or in the cockpit - each desk reformats fields with its own fmt [assertion: Error: expect(locator).toBeVisible() failed] |
| Recovery shows its cost, once-only stamp and residual damage | gap holds | gap: no recovery card shows a quote, a once-only stamp and residual damage on the record - the chain break card publishes no quote or action; drying/treatment once-keys exist engine-side [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears as a label; ids appear only in a title or a… | verified | passed end to end |
| Every number carries a unit and a basis chip (settled, estimate, not published); a… | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| The recovery or retry ends in an in-dialog receipt, and a duplicate shows the original… | gap holds | gap: no duplicate attempt shows an original receipt in the dialog; the API caches the replay silently and the outcome strip shows dedupe words only [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled action states its reason in text, and a missing value is stated rather than… | UNEXPECTED FAIL | Error: expect(locator).toHaveCount(expected) failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/^0$/) · Expected: 0 · Received: 1 (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--f9122--rather-than-shown-as-zero-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--f9122--rather-than-shown-as-zero-/error-context.md) |
| The record is keyboard-complete and readable at 360 px with no horizontal overflow; axe… | verified | passed end to end |
| A test names the behaviour: retry posts once, and basis changes when a value settles | UNEXPECTED FAIL | Error: the replay posted nothing · expect(received).toBe(expected) // Object.is equality · Expected: "afternoon" · Received: "evening" (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--546da-anges-when-a-value-settles-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--546da-anges-when-a-value-settles-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A retried action shows an "already settled" receipt and never posts twice` fails before its gap marker: Error: the replay did not advance the clock again · expect(received).toBe(expected) // Object.is equality · Expected: "afternoon" · Received: "evening".
- **New truth** - `No field displays a UI-invented number; unavailable values are stated honestly` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Covenant headroom') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Covenant headroom') resolved to 2 elements:.
- **New truth** - `Every number carries a unit and a basis chip (settled, estimate, not published); a…` was marked as a known gap but now passes; re-verify the surface and remove the marker.
- **New truth** - `A disabled action states its reason in text, and a missing value is stated rather than…` fails before its gap marker: Error: expect(locator).toHaveCount(expected) failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/^0$/) · Expected: 0 · Received: 1.
- **New truth** - `A test names the behaviour: retry posts once, and basis changes when a value settles` fails before its gap marker: Error: the replay posted nothing · expect(received).toBe(expected) // Object.is equality · Expected: "afternoon" · Received: "evening".



### Notes

- After replaying the same call, the session phase is `evening` instead of the `afternoon` it was after the first submission - the replay advances the clock, which three tests in this spec reject.
- `Covenant headroom` renders twice on the desk, so `getByText('Covenant headroom')` is a strict-mode violation (ambiguous locator); the `/^0$/` count assertion also finds a different number of zero cells than expected.
<!-- test-run-evidence:end -->

## What the prompt asks for

- One record per consequence holding cause, source entity, severity, clock, spread links, recovery stamps, residual damage, valuation, settlement and the latest observation on one page.
- Attribution: every effect names the herd, field, lot, machine, order or buyer that caused it and the entities it reached.
- Honesty: each value is a settled engine number, a labelled estimate, or an explicit "not published" - never a UI-invented number.
- Persistence across ticks, phases, lot splits, herd replacement, snapshots and the day-365 rollover.
- Exactly-once behavior: a repeated or replayed action shows "already settled" with the original receipt instead of posting again.
- Recoverability: the paid recovery, its once-only stamp, its bounded gain and the residual damage it leaves.
- Refusability: the same record explains a refused sale or donation and which action releases it.
- Student legibility: plain-language labels in front of internal names, technical ids one layer down.
- A records directory with named facets (entity type, desk, open/closed, severity), defaulted to open records ranked by nearest deadline.
- A record header, consequence timeline, field table with basis, spread panel, recovery card, valuation/refusal card, settlement ticket, year-boundary card, honest unavailable state and a teaching empty state.
- Cross-desk consistency: the same record id shows the same number everywhere, including the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Records directory | partial | partial | partial | flat id list `records-dialog.tsx:7-115`; desk record lists `office-dialog.tsx:804-864` |
| Single consequence record page | partial | partial | no | `record-page.tsx:19-93` is a generic field dump |
| Cause/source/severity/clock | partial | partial | partial | alerts/deadlines carry them `journal-panel.tsx:508-529,569-632`; record fields capped |
| Per-value basis (settled/estimate/not published) | no | no | no | `BasisChip` only on KPI headers `game-ui.tsx:789-800` and one whole-chain chip `chain-view.tsx:59` |
| Timeline of a consequence | no | no | no | no component renders trigger -> spread -> recovery -> settlement |
| Spread links | partial | no | no | `chain-view.tsx:291-305` groups affected ids without links |
| Recovery card with once-only stamp/residual | partial | partial | no | `chain-view.tsx:241-287` lists stopped/continuing/residual but has no paid action |
| Refusal card | partial | partial | partial | `sale-gate-banner.tsx:53-97`; lien block `outcome-banner.tsx:520-550` |
| Settlement reconciliation | partial | partial | no | `settlement-desk.tsx:550-601`; preview ticket `action-dialog.tsx:983-1072` |
| Year-boundary card | partial | partial | no | `finance-desk.tsx:1332-1437`; `carryover-plan.ts:166-212` |
| Already-settled duplicate receipt | partial | partial | no | dedupe words only `journal-panel.tsx:203-207`; `outcome-banner.tsx:355-364` |
| Honest unavailable state | partial | partial | no | `NotPublished` `game-ui.tsx:211`; used in `chain-view.tsx:197-237` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The Records dialog is an id directory with Search, a kind filter and Copy id (`records-dialog.tsx:51-104`); it cannot open a record, show details or filter by severity or open/closed state.
- `RecordPage` renders raw camelCase field keys and values (`record-page.tsx:63-72`) with no plain label, unit, basis, "since when" or "why it changed" - the opposite of "plain-language labels in front of internal names".
- Basis exists as a component but is applied to desk KPIs and to the whole chain view (`chain-view.tsx:59`), where declaring the entire view "settled" contradicts hops whose day and severity are explicitly unpublished (`chain-view.tsx:156-168,197-237`) - a trust risk.
- There is no consequence timeline anywhere; the closest is the hop list in `chain-view.tsx:134-174` and the vintage table in `perennial-desk.tsx:400-448`.
- Recovery is descriptive only: the break card computes stopped and continuing hops (`chain-plan.ts:400-437`) but publishes no quote or action (`chain-view.tsx:253-256`), so the player cannot recover from the record.
- A retried action shows dedupe words in the outcome strip but no "already settled on day N" receipt linking the original posting (`outcome-banner.tsx:355-364`).
- The spread panel groups ids by kind but each chip is plain text, not a link to its own record (`chain-view.tsx:296-304`).
- Each desk reformats record fields with its own `fmt` (`perennial-desk.tsx:64-70`, `animals-desk.tsx:214-223`, `settlement-desk.tsx:63-69`), so the same id can read differently on two desks.
- Alerts clear only when the underlying field clears in the engine, but the UI only shows an alert-count delta in "Since last turn" (`GameScreen.tsx:941-959`); nothing on the record explains the clearance.
- Notices carry no severity because the engine publishes none (`journal-panel.tsx:646-650`), and the list is capped at ten with totals (`journal-panel.tsx:644-727`).
- The year-boundary card flattens the carryover object into generic rows and money/count/state buckets (`carryover-plan.ts:166-186`), losing which consequence each row belongs to.
- The AI cockpit shows tool names in log lines (`components/ai/log-panel.tsx:209`) but no record id, basis or rejected code per call.

## Proposed UX

- **Entity drawer:** every desk's selected-record panel gains a "Consequence" section: state chip (active, recovering, residual, closed), cause sentence, first day, last change, and a basis chip beside the header.
- **Record sheet:** opening a record from a badge, journal line or entity chip opens a sheet with: header, consequence timeline, field table, spread panel, recovery card, valuation/refusal card and settlement ticket.
- **Timeline:** seven labelled stages - Trigger, Immediate effect, Delayed degradation, Spread, Recovery, Valuation, Settlement - each with day and source; a stage the engine does not publish shows "not reported".
- **Field table:** Label, Value, Unit, Basis chip, Since, and a one-line "why it changed"; tapping the row opens the domain read tool.
- **Basis chips:** settled (solid), estimate (dotted outline plus the word), not published (muted, no number). A count-up ends on the settled value and can be skipped.
- **Spread panel:** affected ids as chips grouped by pen, field, bin, machine or buyer; each opens the downstream record.
- **Recovery card:** action, quote, once-only stamp, expected gain and residual warning before confirm; receipt keeps gain, stamp and residual with "Do another".
- **Refusal card:** outlet, plain code, discount and the release action; the same card at every outlet.
- **Duplicate attempt:** "This treatment was already applied on day 128; the receipt is in the journal", with a link to the original posting and no second charge.
- **Directory:** facets for entity type, desk, open/closed and severity, default open ranked by nearest deadline, with a result count that is the engine's.
- **Year-boundary card:** what carries, what expires and what is re-issued, grouped by consequence rather than by value type.
- **Empty state:** "No consequence records yet. They appear after an animal, field, lot, machine or buyer is affected."

## Data and server needs

- `EntityRecordView` needs a per-field basis (or a typed field row) so the record can label settled, estimate and not published without guessing (`protocol.ts:1044-1058`).
- The records projection caps fields at 14 and links at 12 (`sessions/records.ts:223-224`); consequence-bearing keys (severity, day, dueDay, status, clock, stamp, residual, basis) must be prioritized over arbitrary scalars.
- Publish recovery results with once-only stamp, gain and residual in the tool data so the receipt can show them (`chain-view.tsx` has no such data today; `chain-plan.ts:400-437` computes reachability only).
- Publish the record id on settlement postings and on alerts/deadlines so ticket lines can carry record ids (`settlement-desk.tsx:550-601` reads the ticket but not a record id).
- Add a `basis` field to alerts and deadlines where the engine has one; `journal-panel.tsx:508-529` already reads `basis` when present.
- Expose the year-boundary carryover with its source consequence ids, not only flattened values (`sessions/observation.ts:3082-3091`; `carryover-plan.ts`).

## Accessibility

- Keyboard: Records -> facets -> record row -> Enter opens the sheet -> Tab reaches timeline, fields, spread, recovery -> Escape closes and returns focus to the row.
- Tables expose row and column headers; basis, severity and hold are icon plus text, never colour alone.
- Units (kg, L, bu, days, dollars) always shown with tabular figures.
- Reduced motion turns the timeline into a plain list; no count-up is required to read a value.
- Plain 8th-grade copy with a first-use tooltip for a domain term.
- At 360 px the header, field table and timeline stack in one column - the field table becomes labelled rows, not a sideways scroll; action buttons are 44 px; the sheet is axe-clean with the record open.

## Player mental model and learnability

- **Prerequisites:** actions have effects, effects can persist, and a record is evidence rather than a warning.
- **Likely misconception:** "If the alert is gone, the damage is gone." The correction: an alert clears only when the underlying field clears, and residual damage stays.
- **First success:** opening one record and following the cause to its receipt.
- **Teaching order:** notice -> record -> recovery -> refusal -> settlement -> year-boundary carryover.
- **Safe practice:** practice mode; records are read-only except the explicit action buttons.

## Usability risks

- **A notice is mistaken for persisted state** - prevention: "notice" vs "persisted field" labels; recovery: open the underlying entity from the record.
- **An estimate is read as settled** - prevention: a basis chip on every number; recovery: compare against the settlement ticket.
- **A retry is feared to double-charge** - prevention: the already-settled receipt with the original id; recovery: the journal keeps the single posting.
- **Trust risk: two desks show different numbers** - prevention: one record id and one formatting source everywhere; recovery: the reconciliation view shows both sides side by side.
- **A missing value is read as zero** - prevention: "not published" in words with no placeholder number; recovery: the domain read tool is offered in the same row.

## Emotional experience and pacing

- **Before:** mild suspicion - will the game actually remember this?
- **During:** focus while tracing one chain from cause to consequence.
- **After:** trust when the receipt matches what was promised.
- **Peak and ending:** the peak is a carried record that explains a year-boundary price; the ending is a clean reconciliation. Remove the feeling of being punished by an invisible system.

## Juice and feedback moments

- **Record stamps in** (level 2): the header settles from "pending" to "active" with the day; reduced motion: static header; sound: one soft stamp, opt-in.
- **Timeline trace** (level 1): one segment advances as the player selects it; reduced motion: instant highlight; sound: none.
- **Receipt reconciles** (level 2): lines align and the delta reads zero; reduced motion: final numbers; sound: one quiet click, opt-in.
- **Year-boundary carry** (level 3, milestone): the carryover card counts the carried records and the NAV effect once; reduced motion: final card; sound: a low seasonal chime, opt-in.

## Open questions

- Should a record be per entity or per event when one event touches several entities?
- How much internal field detail is useful before the record becomes a debug screen?
- What default sort helps a student most: severity, recency or nearest deadline?
- Does a basis chip per value create trust, or does it read as noise when most values are settled?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every record names its cause, severity, affected ids, clock and basis.
- [ ] Persisted state, notices and advisory projections are visually distinct.
- [ ] A retried action shows an already-settled receipt and never posts twice.
- [ ] A record survives the year boundary and shows exactly what carried.
- [ ] No field displays a UI-invented number; unavailable values are stated honestly.
- [ ] The same record id and value appear on every desk and in the cockpit.
- [ ] Recovery shows its cost, once-only stamp and residual damage.
- [ ] No raw tool name, JSON or id appears as a label; ids appear only in a title or disclosure.
- [ ] Every number carries a unit and a basis chip; a count-up ends on the settled value.
- [ ] The recovery or retry ends in an in-dialog receipt, and a duplicate shows the original receipt without a second post.
- [ ] A disabled action states its reason in text, and a missing value is stated rather than shown as zero.
- [ ] The record is keyboard-complete and readable at 360 px with no horizontal overflow; axe reports no serious or critical violations with the record open.
- [ ] A test names the behaviour: retry posts once, and the basis changes when a value settles.

## Core dependencies (out of scope)

- The persisted fields, stamps and writers behind each record are engine state; the UI reads and displays them.
- Settlement, NAV and idempotency keys are engine truth; the UI reconciles but never recomputes.
- Grades, holds, withdrawal windows and buyer refusal codes come from the engine and catalog.
- Evidence classes and run identity are audit metadata; the player UI shows basis instead.
