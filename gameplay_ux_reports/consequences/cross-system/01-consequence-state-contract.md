# Consequence state contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/01-consequence-state-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - records, journal, settlement and carryover exist and are linked by id, but there is no single consequence page: basis (settled, estimate, not published) is not carried on record fields, alerts render as one summary line, retries do not show an original receipt, and the AI cockpit shows log text rather than the call, record id and rejected code.

## What the prompt asks for

- One record per consequence: cause, source entity, severity, clock, spread links, recovery stamps, residual damage, valuation, settlement and the latest observation on one page.
- Attributable: every effect names the herd, field, lot, machine, order or buyer that caused it and the entities it reached.
- Bounded and honest: each value is a settled engine number, a labelled estimate, or an honest "not published" state - never a UI-invented number.
- Persistent: the record survives ticks, phases, lot splits, herd replacement, snapshots and the day-365 rollover.
- Exactly once: a repeated or replayed action shows "already settled" with the original receipt instead of posting again.
- Recoverable: the record links the paid recovery, its once-only stamp, its bounded gain and the residual damage it leaves.
- Refusable: the same record explains why a sale or donation was refused and which action releases it.
- Legible to a student: plain-language labels in front of internal names, with the technical id one layer down.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One page per record with cause, severity, clock, spread, recovery, residual, valuation, settlement | partial | partial | no | Record page `record-page.tsx:35-90`; fields capped `sessions/records.ts:125,149-165`; no cause/severity/basis fields in `EntityRecordView` `protocol.ts:636-644` |
| Attribution to the source and reached entities | partial | partial | no | `links` from id-suffixed keys `sessions/records.ts:128-147`; Related records `office-dialog.tsx:410-412` via `office-links.ts:16-39`; Mentions `office-links.ts:41-56` |
| Settled vs estimate vs not published, visibly distinct | partial | partial | no | Season recap `estimated` badge `season-recap.tsx:12-40`; settlement estimate flag `settlement-preview.ts:14,177`; no basis on record fields |
| Persistence across the year boundary | partial | partial | no | Carryover desk `finance-desk.tsx:259-263,809-908`; `carryover-plan.ts:44,162-213`; `desks.carryover` is `unknown` `protocol.ts:954` |
| Exactly-once retry with the original receipt | partial | partial | no | Engine codes `ALREADY_SETTLED` (`tools/registry/finance.ts:934`); generic `explainCode` `language.ts:35-43`; no receipt lookup |
| Recovery with cost, once-only stamp, gain and residual | partial | partial | no | Settlement Recovery tab `settlement-desk.tsx:40-46,626-636`; `recoveryRows` `settlement-plan.ts:301-323`; withdrawal clocks `herd-plan.ts:281-315` |
| Refusal explained with the releasing action | partial | partial | no | `OutcomeBanner` held codes `outcome-banner.tsx:20-38`, enabling tool `221-231`; no gate matrix |
| Student-legible labels ahead of internal ids | partial | partial | no | Raw schema keys in the field table `record-page.tsx:63-72`; kind chips `records-dialog.tsx:82-85`; `titleCase` in desks |
| Journal line per consequence with a record link | partial | partial | no | Turns tab `journal-panel.tsx:265-282`; Inbox tab `285-345`; Alerts tab shows only the summary text `346-362` |
| Settlement reconciliation against the record | partial | partial | no | `reconcileTicket` `ticket-reconcile.ts:47-72`; Tickets/Recap `settlement-desk.tsx:40-46` |
| Latest observation on the record | partial | partial | no | Live metrics `record-context.ts:37-64`; no timestamp or basis |
| AI cockpit call list with record id and rejected code | no | no | partial | Job log and timeline `AIScreen.tsx:806-850`; timeline filters log keywords `182-192`; decision trace lives on the evidence page `RunDetail.tsx:553` |

## Gaps

- `EntityRecordView` carries only `kind`, `id`, `label`, `detail`, `fields` and `links` (`protocol.ts:636-644`). There is no cause, severity, clock, basis, residual or settlement id, so the "one record" page cannot be assembled from the contract the player sees.
- Records are a lossy walk of farm state, not an event log: at most 800 records, 14 scalar fields and one record per `kind:id` (`sessions/records.ts:12-15,125,149-165,199-216`), with `ledger`, `events`, `notices`, `scheduled`, `memory` and `evidence` skipped (`17-30`). A consequence that lives in the ledger or an event cannot be opened from here.
- Basis is absent from every record field. The UI shows raw numbers with no chip saying settled, estimate or not published; only the season recap and settlement preview label estimates (`season-recap.tsx:12-40`; `settlement-preview.ts:14,177`).
- Alerts and deadlines are `unknown[]` (`protocol.ts:1197-1198`) and the Journal renders them as one line of text (`journal-panel.tsx:346-390`). Severity, `expectedWindow`, `nextOpenDay`, `enablingTool` and any advisory basis are dropped before the player sees them.
- Retry safety is engine-side: the code `ALREADY_SETTLED` exists (`tools/registry/finance.ts:934`; `advanced-systems.ts:625,1164,2152`) but the banner falls back to `explainCode`, and there is no way to open the original receipt or its record id.
- Recovery is a settlement-side aggregate (`settlement-plan.ts:301-323`) and a herd withdrawal clock (`herd-plan.ts:281-315`), but nothing ties a paid recovery to the record it healed, its once-only stamp or the residual damage it left.
- The AI cockpit is a log stream: timeline entries are keyword-filtered log lines (`AIScreen.tsx:182-192`), not structured calls with entity ids and rejected codes. The decision trace that does group calls by round exists only on `RunDetail` (`decision-trace-panel.tsx:163`; `RunDetail.tsx:553`).
- Cross-desk consistency is not guaranteed by construction: each desk re-reads the same truncated `records` array with its own regexes (`perennial-desk.tsx:107-109`; `neighbours-desk.tsx:27-29`), and the same entity can show different subsets on two desks.
- The carryover view is a bounded flattening of an untyped record into 40 rows (`carryover-plan.ts:162-213`) inside the Finance desk, not a year-boundary card that says what carried, what expired and what was re-issued.
- There is no honest unavailable state outside the season recap's `not reported` rows (`season-recap.ts:41-49`); a missing field simply disappears from the record table.

## Proposed UX

- **Entry:** Office -> All records -> a record, or a Journal line -> its linked record chip (`journal-panel.tsx:265-282`). The record page becomes the consequence page, not a field dump.
- **Record header:** entity chip, plain cause sentence, severity icon plus word, state (`active`, `recovering`, `residual`, `closed`), first day, last change and a basis chip on every number.
- **Field table:** label, value, unit, basis chip (`Settled`, `Estimate`, `Not published`), since when, and a one-line "why it changed". Unpublished fields say "The engine does not publish a value for this field yet." with no placeholder.
- **Consequence timeline:** trigger, immediate effect, delayed degradation, spread, recovery, valuation, settlement - each with its day, source and record link.
- **Spread panel:** reached ids as chips grouped by pen, field, bin, machine or buyer, each opening its own record; a note when no tracked link exists.
- **Recovery card:** action, quote, once-only stamp, expected gain and residual warning before confirmation; after, the receipt and what remains.
- **Refusal card:** outlet, code in plain words, discount and the releasing action, with the same card at every outlet.
- **Retry state:** "This treatment was already applied on day 128" with a button to the original journal entry and record id, never a second posting.
- **Year-boundary card:** carried records, expired records and re-issued records, with the NAV effect counted once.
- **Primary flow:** notice a badge -> open the record -> read cause and basis -> act or defer -> watch the field clear (or not) -> reconcile at settlement -> keep the receipt.
- **Empty state:** "No consequence records yet. They appear after an animal, field, lot, machine or buyer is affected."

## Data and server needs

- Extend `EntityRecordView` (`protocol.ts:636-644`) with `cause`, `severity`, `basis`, `firstDay`, `lastChangeDay`, `state`, `residual` and `settlementId`, or add a typed `ConsequenceRecordView` beside it.
- Project persisted fields and their writers as records instead of skipping `ledger`, `events` and `notices` (`sessions/records.ts:17-30`), with pagination rather than a 14-field truncation.
- Type `alerts` and `deadlines` (`protocol.ts:1197-1198`) so severity, window, next open day, enabling tool and basis reach the Journal.
- Expose a receipt lookup by record id and idempotency key for the "already settled" state (`tools/registry/finance.ts:934`).
- Add a year-boundary projection (carried, expired, re-issued) rather than the untyped `carryover` (`protocol.ts:954`; `finance-desk.tsx:259-263`).
- Give the AI cockpit the structured call list already derived by `decision-trace.ts` instead of raw log text (`AIScreen.tsx:806-850`; `RunDetail.tsx:553`).
- Keep settlement, NAV and idempotency engine-owned; the UI reconciles (`ticket-reconcile.ts:47-72`) and never recomputes.

## Accessibility

- Keyboard path: Records -> filter -> record -> tab -> action -> confirm, with focus restored on close (`useFocusTrap` in `records-dialog.tsx:16`).
- Tables expose row and column headers; severity, hold and basis are icon plus text, never colour alone.
- Units (kg, L, bu, days, dollars) always shown with `tabular-nums`; no count-up is needed to read a value.
- Reduced motion turns the timeline into a plain list; `fb-rise`/`fb-stamp` already fall back under `prefers-reduced-motion` (`global.css:216-219`).
- Plain 8th-grade copy; a domain term is explained in a tooltip on first use through the glossary (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** actions have effects, effects can persist, and a record is evidence rather than a warning.
- **Likely misconception:** "If the alert is gone, the damage is gone." The correction: an alert clears only when the underlying field clears, and residual damage stays on the record.
- **First success:** opening one record and following the cause all the way to its receipt.
- **Teaching order:** notice -> record -> recovery -> refusal -> settlement -> year-boundary carryover.
- **Safe practice:** practice mode; records are read-only except for explicit action buttons.

## Usability risks

- **A notice is mistaken for persisted state** - prevention: records label "notice" versus "persisted field"; recovery: open the underlying entity from the record.
- **An estimate is read as settled** - prevention: a basis chip on every number; recovery: compare against the settlement ticket.
- **A retry is feared to double-charge** - prevention: the "already settled" receipt with the original id; recovery: the journal keeps the single posting.
- **Trust risk: two desks show different numbers** - prevention: one record id and one basis everywhere; recovery: the reconciliation view shows both sides side by side (`ticket-reconcile.ts:47-72`).

## Emotional experience and pacing

- **Before:** mild suspicion - will the game actually remember this?
- **During:** focus while tracing one chain from cause to consequence.
- **After:** trust when the receipt matches what was promised.
- **Peak and ending:** the peak is a carried record that explains a year-boundary price; the ending is a clean reconciliation. Remove the feeling of being punished by an invisible system.

## Juice and feedback moments

- **Record stamps in** (level 2): the header settles from "pending" to "active" with the day; reduced motion: static header; sound: one soft stamp, opt-in.
- **Timeline trace** (level 1): one segment advances as the player selects it; reduced motion: instant highlight; sound: none.
- **Receipt reconciles** (level 2): the lines align and the delta reads zero; reduced motion: final numbers; sound: one quiet click, opt-in.
- **Year-boundary carry** (level 3, milestone): the carryover card counts the carried records and the NAV effect once; reduced motion: final card; sound: a low seasonal chime, opt-in.

## Open questions

- Should a record be per entity or per event when one event touches several entities?
- How much internal field detail is useful before the record becomes a debug screen?
- What default sort helps a student most: severity, recency or nearest deadline?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every record names its cause, severity, affected ids, clock and basis.
- [ ] Persisted state, notices and advisory projections are visually distinct.
- [ ] A retried action shows an "already settled" receipt and never posts twice.
- [ ] A record survives the year boundary and shows exactly what carried.
- [ ] No field displays a UI-invented number; unavailable values are stated honestly.
- [ ] The same record id and value appear on every desk and in the cockpit.
- [ ] Recovery shows its cost, once-only stamp and residual damage.

## Core dependencies (out of scope)

- The persisted fields, stamps and writers behind each record are engine state; the UI reads and displays them.
- Settlement, NAV and idempotency keys are engine truth; the UI reconciles but never recomputes.
- Grades, holds, withdrawal windows and buyer refusal codes come from the engine and catalog.
- Evidence classes and run identity are audit metadata; the player UI shows basis (settled, estimate, not published) instead.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `EntityRecordView` carries only `kind`, `id`, `label`, `detail`, `fields` and `links` (`protocol.ts:636-644`). There is no cause, severity, clock, basis, residual or settlement id, so the "one record" page cannot be assembled from the contract the player sees.
  - Records are a lossy walk of farm state, not an event log: at most 800 records, 14 scalar fields and one record per `kind:id` (`sessions/records.ts:12-15,125,149-165,199-216`), with `ledger`, `events`, `notices`, `scheduled`, `memory` and `evidence` skipped (`17-30`). A consequence that lives in the ledger or an event cannot be opened from here.
  - Basis is absent from every record field. The UI shows raw numbers with no chip saying settled, estimate or not published; only the season recap and settlement preview label estimates (`season-recap.tsx:12-40`; `settlement-preview.ts:14,177`).
  - Alerts and deadlines are `unknown[]` (`protocol.ts:1197-1198`) and the Journal renders them as one line of text (`journal-panel.tsx:346-390`). Severity, `expectedWindow`, `nextOpenDay`, `enablingTool` and any advisory basis are dropped before the player sees them.
  - Retry safety is engine-side: the code `ALREADY_SETTLED` exists (`tools/registry/finance.ts:934`; `advanced-systems.ts:625,1164,2152`) but the banner falls back to `explainCode`, and there is no way to open the original receipt or its record id.
  - Recovery is a settlement-side aggregate (`settlement-plan.ts:301-323`) and a herd withdrawal clock (`herd-plan.ts:281-315`), but nothing ties a paid recovery to the record it healed, its once-only stamp or the residual damage it left.
  - The AI cockpit is a log stream: timeline entries are keyword-filtered log lines (`AIScreen.tsx:182-192`), not structured calls with entity ids and rejected codes. The decision trace that does group calls by round exists only on `RunDetail` (`decision-trace-panel.tsx:163`; `RunDetail.tsx:553`).
  - Cross-desk consistency is not guaranteed by construction: each desk re-reads the same truncated `records` array with its own regexes (`perennial-desk.tsx:107-109`; `neighbours-desk.tsx:27-29`), and the same entity can show different subsets on two desks.
  - The carryover view is a bounded flattening of an untyped record into 40 rows (`carryover-plan.ts:162-213`) inside the Finance desk, not a year-boundary card that says what carried, what expired and what was re-issued.
  - There is no honest unavailable state outside the season recap's `not reported` rows (`season-recap.ts:41-49`); a missing field simply disappears from the record table.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
