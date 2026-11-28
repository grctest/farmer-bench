# Stage 5 — Wet-grain risk (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`advanceWetHoldingClocks`, `mycotoxinRiskIndex`, `siloHeatingRisk`, bin preparation/mixing and Night shrink are source-supported with one-time shrink posting and stagedlots handled differently.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Wet-holding clocks / heating / capacity | `storage-logistics.ts#advanceWetHoldingClocks:405` / `#siloHeatingRisk:603` / `#storageCapacityAvailable:371` | source-verified |
| Mycotoxin / shrink | `drying.ts#mycotoxinRiskIndex:751` / `#grainNightShrinkLoss:374` | source-verified |
| Night market system | `market-system.ts#createMarketSystem` | source-verified |

## Complete trace

- **Public tool/action & schema:** observed through `get_storage_status` (`*`); risk is Night-driven.
- **Registration & availability:** read tool `phase:'*'`.
- **Handler:** n/a (engine Night path).
- **Engine mutation:** Night advances wet clocks, applies shrink once; bin prep/mixing recorded.
- **Scheduler/Night caller:** `createMarketSystem` Night pass calls shrink and risk helpers.
- **Persisted state/invariants:** staged vs stored lots distinguished; unique lot IDs; one-time shrink.
- **Observation/alert:** warm/wet warnings precede loss; `buildObservation` surfaces them.
- **Ledger/NAV settlement:** quantity/value shrink posts once; dried lot not billed elevator drying again.
- **Exact source symbols:** `storage-logistics.ts#advanceWetHoldingClocks/#siloHeatingRisk`, `drying.ts#mycotoxinRiskIndex/#grainNightShrinkLoss`, `market-system.ts#createMarketSystem`.

**No finding.**
