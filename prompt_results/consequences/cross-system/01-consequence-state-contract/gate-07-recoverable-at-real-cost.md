# Gate 7 — Recoverable at real cost

| Trace element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock action=treat`, `manage_storage`/`dry_batch`, `start_work_order` (tillage/repair), `donate`(disposal) |
| Registration/availability predicate | Domain availability + phase; storage/drying only when lots/bin exist |
| Handler | `livestock-health.ts#recordTreatment`; `drying.ts#dryGrainLot`; `crop-operations.ts` tillage; `finance.ts#recordCustomWorkSale` |
| Engine mutation | Treatment record + withdrawal ticks; drying heat-damage stamp + moisture reduction; compaction relief |
| Scheduler/Night caller | Night dryer controller (`automation-effects.ts`) uses the same `dryGrainLot` |
| Persisted state | `HerdState.treatments`, `InventoryLotState.heatDamageApplied`, `FieldState.compaction`, once-only keys |
| Observation/alert | Recovery tool disclosed before loss; post-action observation reflects residual |
| Recovery action | Costed action with bounded gain; repeat detection via `careTaskClaimedThisTick`/`careTaskClaimedThisDay`, `heatDamageApplied`, `customWorkCompletionKey` |
| Buyer/disposal gate | Residual withdrawal/hold/grade still refused at every outlet after recovery |
| Ledger/NAV settlement | One ledger posting per paid action; NAV reflects cost + residual |
| Exact source symbol(s) | `livestock-health.ts#recordTreatment`, `drying.ts#dryGrainLot`, `care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `finance.ts#customWorkCompletionKey` |
| Evidence class | source-verified |

**Gate verdict: Pass.** Recovery paths are priced, idempotent, and retain
residual damage (withdrawal clocks, heat-damage share, grade caps). F-04 notes
that the wet-holding clock is cleared at safe moisture rather than retained as a
history field.
