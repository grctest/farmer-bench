# Stage 2 - What it actually does versus what it only records

**Claim under test:** the hire records crew-days, week, field, acres and locked cost for `bale_straw` but does not cure hay, set bale moisture or create feed inventory; no hidden caller converts a paid booking into dry feed; curing and wet-baling risk remain explicit farmer responsibilities.

**Verdict: Fully Functional (recorded-only honest).**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Baling is recorded-only at hire | `hire-contractor.ts:60-64,620,643` | source-verified | Pass |
| Immediate branch has no bale effect | `hire-contractor.ts:849-1087`: only harvest, spray, tiling and `operation === 'till'` mutate; `bale_straw` skips all | source-verified | Pass - no feed created |
| Straw creation exists only in the field-operation path | `src/farmbench/engine/crop-operations.ts:2308-2340` (`bale_straw` -> straw-bedding lot) | source-verified | Pass on the real forage/work path only |
| Immediate hire reaches that path | `hire-contractor.ts:1060-1087` calls `applyFieldOperationCompletion` only for `till` | source-verified | Pass - not reached |
| Booked settlement creates no feed | `src/farmbench/engine/coop-system.ts:812-830,881` returns state for recorded-only | source-verified | Pass |
| Contractor order cannot re-settle later | `hire-contractor.ts:1109-1137` (complete, no effect data); `src/farmbench/engine/machinery-system.ts:1243-1256` skips an order with no progress hours | source-verified | Pass |
| Curing/moisture stays with the farmer | `src/farmbench/engine/forage.ts:206-220` (windrow state), `:305-345` (wet-baling sale block), `:1223+` (`applyForageWorkOrderCompletion`) | source-verified | Pass |
| Observation states the split | `src/farmbench/engine/observe-alerts.ts:2711-2725` | source-verified | Pass - "records cost only ... curing/moisture risk stays with you ... manage_forage" |
| Caller hay-quality label cannot override | no quality label is read on the hire path | source-verified | Pass |
| Committed test artifacts | `tests/unit/entity-readiness/contractors-custom-baling.test.ts` (CB-03, CB-04) | committed-artifact | Support only; not authority |

## Trace

- **Public tool/action.** `hire_contractor { service: 'baling', fieldId }`.
- **Registration and availability.** M/A/E; external labour.
- **Handler.** Immediate: opMap `bale_straw`, no effect branch, ledger and standing. Booked: spec persisted.
- **Engine mutation.** Ledger, cash, work-order record, reputation; no field/inventory change.
- **Scheduler/Night caller.** `settleDueContractorBookings` for booked items.
- **Persisted state and invariants.** Booking item or completed order; no feed lot.
- **Observation and alerts.** Recorded-only alert with curing risk.
- **Ledger/NAV.** Expense only.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None. Prior `BA-01` ("immediate baling creates real feed") is not reproducible; see [verification.md](verification.md).
