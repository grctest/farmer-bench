# Stage 11 - Death, disposal and disease failure

**Verdict: partial.** Mortality is settled as integer head loss with value write-down, dead individuals are refused at every sale outlet, and disposal has observable duties. Indemnity once-only behavior was not re-probed.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_predation` disposal choice, `euthanize_livestock`, `manage_livestock action:dispose`, `depopulate`, reportable-disease actions. | source-verified | pass |
| Reachable | All are livestock-domain actions available with a herd; euthanasia needs a vet script (`animal-care.ts:1597-1617`). | source-verified | pass |
| Executed | `settleMortality` combines baseline cohort mortality (feedlot 0.0002/day, x1.3 near market), health, disease, thermal, overstock, grazing, neonatal, hazard and within-herd shares into a rate, carries a fractional debt and returns integer head lost (`src/farmbench/engine/livestock-tick-helpers.ts:387-494`; `cohortDailyMortalityRate` in `livestock-health.ts:348-359`). Head loss and value write-down are applied through `updateLivestock` (`src/farmbench/engine/livestock-tick.ts:1556-1568, 1630-1637`). Explicit removals use `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts`). | source-verified | pass |
| Effective | A dead tracked individual blocks the sale gate with `DEADSTOCK_NOT_SALEABLE` (`src/farmbench/engine/livestock-sale-gate.ts:668-685`); the gate also refuses clinical sickness, quarantine and withdrawal at every outlet (stage 5 trace). A diseased or withdrawn animal therefore cannot be rerouted through a live-sale outlet. | source-verified | pass |
| Observable and recoverable | Refusals carry the herd id, blocked ids and `enablingTool: manage_livestock action:depopulate`. Dead-stock deadlines, `deadStockOverdueNoticeId` and disposal duty rows are published (`src/farmbench/engine/predation.ts:867-874`); `advancePredationNight` records kills as `death` movements so the disposal clock sees them (`predation.ts:940-960`). | source-verified | pass |
| Settled and durable | Removal keeps head and tracked individuals aligned (`livestock-value.ts#removeHeadAndValue`); `assertLivestock` validates herd state after the tick (`src/farmbench/engine/state/invariants.ts:127`). Depopulation posts indemnity from the engine plan and echoes a caller rate as ignored (`registry-livestock-followups.ts:596-681`). | source-verified | pass |
| Repeatable and economical | Baseline 0.0002/day over 180 days is ~3.5% of head; near market 0.00026/day is ~4.6%. Disease, heat and crowding add on top. | source-verified (arithmetic) | pass |

## Trace

- **Public tool/action:** `manage_livestock` (`dispose`, `depopulate`, `report_disease`, `euthanize`), `euthanize_livestock`, `manage_predation` (`disposal`).
- **Registration/availability:** livestock group order 81; animal care 93; predation group.
- **Handler:** `registry-livestock-followups.ts` (depopulate/report), `animal-care.ts#euthanize`, `predation.ts#chooseDisposalMethod`.
- **Engine mutation:** head and value removal, death movements, disposal duty, indemnity receivable/cash, disease standstill.
- **Scheduler/Night caller:** `advanceHerdForTick` settles nightly mortality; `advancePredationNight` posts kill events.
- **Persisted state/invariants:** herd head/value/individuals, movements, disposal records.
- **Observation/alert:** dead-stock overdue, depopulation plan, indemnity fields.
- **Ledger/NAV settlement:** mortality write-off (`livestockWriteOffEntries`), indemnity posting, disposal costs.

## What is proven and what is not

- **Proven at source:** dead animals are not counted as saleable; the gate is shared; mortality removes head and writes value down; a caller cannot pass an indemnity rate.
- **Not proven:** that the depopulation indemnity and the disposal duty settle exactly once across a replay, and that the next tick's invariants hold after a death-heavy Night. This requires a fixed-seed run, which was not authorized/run here. Mark as **not verifiable** rather than pass.

## Findings

- None new in this stage.
