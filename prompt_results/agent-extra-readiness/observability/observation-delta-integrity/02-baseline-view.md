# Stage 2 — Baseline view

## Question

Does the before observation expose notice count, work-order count, cash, debt, and NAV in a form the agent can reconcile later?

## Intended contract (docs)

`lat.md/tools.md#Observations` states that `buildObservation` projects notices, work orders and a terminal-basis NAV into one `Observation`, with notice volume capped and terminal work orders filtered. `lat.md/state-model.md#NAV views` defines the basis-tagged NAV helpers, and `lat.md/design-decisions.md#Hash order` notes that `buildObservation` sorts by code units so the view is deterministic. `lat.md/finance.md#Night settlement` describes which cash and debt movements the nightly passes produce.

## What works

- Seed-1 baseline (`delta-reconcile.ts`, day 1 morning): `noticeCount:0`, `workOrderCount:0`, `finance:{cashCents:10000000, debtCents:0, operatingLineCents:5000000, navCents:21166000}`.
- The fields are assembled in `src/farmbench/engine/observe.ts#buildObservation:1208-1252`: `workOrderCount: workOrders.length` (line 1230), `noticeCount: state.notices.length` (line 1231), `notices: …slice(-MAX_OBSERVED_NOTICES)…` (lines 1006-1021), and `finance` (lines 1236-1246).
- NAV follows the terminal-basis rule — `options.navCents ?? terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` (lines 1243-1245) — consistent with `lat.md/state-model.md#NAV views`.
- The full view is rich: the probe counted 30 top-level keys including `cashFlow`, `opportunities`, `deadlines`, `readiness`, `fields`, `herds`, `activity.postings`.

## What is broken or missing for an AI agent

- **Two different notice populations.** `noticeCount` is the full `state.notices.length` (line 1231) while the visible `notices` array is only the last `MAX_OBSERVED_NOTICES = 100` (lines 41-42, 1006-1021). The agent is told a count it cannot enumerate; `lat.md/tools.md#Observations` admits the cap but does not reconcile it with the count.
- **Work-order count uses the filtered list.** `workOrders` excludes `complete`/`cancelled`/`failed` orders (lines 166-170, 858-859), so `workOrderCount` counts visible orders, not `state.workOrders.length`. This is self-consistent with `changes.workOrders`, but differs semantically from `noticeCount` — the two "counts" mean different things.
- **`navCents` is typed optional** (`src/farmbench/engine/observe.ts#Observation.finance.navCents:503`) with the comment that hand-built delegation observations omit it. `buildObservation` always populates it, but the optional type is what allows the delta fallback in F3 to fabricate a movement.

## Fix

1. Publish cap metadata alongside the counts: e.g. `noticeCount` (visible) plus `noticeCountTotal` (state) and `noticeViewWindow:{from,to}`, so the agent can tell "left the view" from "left the farm".
2. State explicitly in `lat.md/tools.md#Observations` that `workOrderCount` is the visible (non-terminal) count while `noticeCount` is the full state count, or align both to the same population.
3. Make `navCents` required on `Observation` and reserve the optional shape for a distinct `HandBuiltObservation` type, removing the undefined-side ambiguity.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667,1208-1252`, `#MAX_OBSERVED_NOTICES:41-42`, `#TERMINAL_WORK_ORDER_STATUSES:166-170`, `#Observation.finance.navCents:494-504`; `lat.md/tools.md#Observations`, `lat.md/state-model.md#NAV views`, `lat.md/finance.md#Night settlement`; seed-1 probe `delta-reconcile.ts` (`before`, `after`, `reconciliation` fields).
