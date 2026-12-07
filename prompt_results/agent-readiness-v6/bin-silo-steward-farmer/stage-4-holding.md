# Stage 4 - Holding

`manage_storage action=aerate` and its moisture, value, wet-holding and heating effects.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `manage_storage action=aerate` (`src/farmbench/tools/registry/storage.ts:1226`, `:1814`). |
| Reachable | pass | Needs a stored/moist lot and cash for the fan. |
| Executed | pass | `aerateGrainLot` (`src/farmbench/engine/drying.ts:1712`) mutates the lot. |
| Effective | partial | Moisture moves toward equilibrium, but the exchange rate is caller-supplied (F-42-1). |
| Observable/recoverable | pass | Returns previous/new moisture, equilibrium, fan cost, quantity and value. |
| Settled/durable | pass | Moisture, grade, quantity, value persist; wet clock cleared when dry (`:1811`). |
| Repeatable/economical | partial | Repeated calls with the max exchange rate dominate any realistic rate at the same cost. |

## Trace

- Public tool/action and schema: `manage_storage {action: 'aerate', lotId, airflowHours?, exchangeRatePerHour?}`.
- Registration/availability: provider-visible.
- Handler: `aerateStorage` (`storage.ts:1226-1274`).
- Engine mutation: lot moisture, grade, quantity, value; ledger utilities debit.
- Scheduler/Night caller: `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:788`) is called at `src/farmbench/engine/market-system.ts:415`.
- Persisted state/invariants: moisture 0..100, airflow hours capped (`AERATION_MAX_AIRFLOW_HOURS_PER_CALL`).
- Observation/alert: heating readout; wet-holding limits reached.
- Ledger/NAV: utilities debit (`drying.ts:1769-1777`).
- Source symbol: `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (`:809`), `#aerateGrainLot` (`:1712`); `src/farmbench/tools/registry/storage.ts:1239`.
- Evidence class: source-verified.

## Notes

Fan cost is state/catalog authority: the tool passes
`AERATION_FAN_COST_CENTS_PER_HOUR`, not a caller number (`storage.ts:1240`), so
H-42-1 is fixed. However `exchangeRatePerHour` is forwarded from the caller
with only a default of 0.1 (`:1239`) and a 0..1 bound inside the engine
(`drying.ts:1737-1739`). An agent can always pass 1.0 and reach equilibrium in
one call for the same fan cost.
