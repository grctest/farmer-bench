# Gate 2 — Immediate and stateful

| Trace element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock` (feed/water/treat), `store_grain`, `start_work_order`, `donate`, `sell_product`, `end_day` |
| Registration/availability predicate | `availableToolsForState` (agent-admitted, availability predicate, domain prerequisite) |
| Handler | Tool handler resolves target entity id from persisted ids; no caller-supplied grade/health accepted |
| Engine mutation | `care.ts#recordCareTask` writes `HerdState.care` stamps + `healthPct`; `storage-logistics.ts` writes `wetHoldingHours`; `crop-operations.ts` writes `compaction`/`deepCompaction`; `food-safety.ts`/`drying.ts` write `grade`/`lotHoldUntilTick`/`heatDamageApplied` |
| Scheduler/Night caller | `livestock-tick.ts#advanceHerdForTick` applies daily care penalty; Night markets/drying settle shrink |
| Persisted state | First effect is a persisted health/condition/quality/contamination/capacity field, never a notice-only change |
| Observation/alert | Later; observation reads the same persisted field |
| Recovery action | Bounded treatment/drying/repair |
| Buyer/disposal gate | `lotConsumptionBlock`, `livestockSaleGate` |
| Ledger/NAV settlement | `postLedgerEntry` for paid actions; `computeNav` reflects persisted value |
| Exact source symbol(s) | `care.ts#recordCareTask`, `storage-logistics.ts`, `crop-operations.ts`, `drying.ts#dryGrainLot`, `food-safety.ts#lotConsumptionBlock` |
| Evidence class | source-verified |

**Gate verdict: Pass.** The first consequence is written to a persisted domain
field (health, compaction, wet-holding clock, grade, hold, care stamps), not to
a transient notice or advisory projection. `validateToolArgs`/`callerAttestationIgnoredArgs`
prevent a caller label from substituting for the persisted field.
