# Stage 3 - Operation (outlet, block, unblock, soil-water path)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_water_ops {action:'outlet'|'block'|'unblock'}` registered once (`waterOpsToolEntries`), phase `M/A/E`. |
| Reachable | pass | Requires an installed tile system.
| Executed | pass | `src/farmbench/engine/water-operations.ts#setDrainageOutlet`/`#setDrainageBlocked` persist the setting; the agronomy soil-water path calls `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` and `#tileDrainageForSoilWater`.
| Effective | pass | `#controlledDrainageRetention` holds part of the flow, `#effectiveDrainageCoefficientMmPerDay` applies condition/blowout/outlet/control/service derates, and `#drainageTrafficabilityGain`/`#tileReopensField` change `isTrafficable` and work windows - not just stored settings. |
| Observable / recoverable | pass | Status shows outlet mode, retention and effective capacity. |
| Settled / durable | pass | Settings persist.
| Repeatable / economical | pass | Toggle any day.

## Trace

- Tool: `manage_water_ops`.
- Engine: `setDrainageOutlet`, `setDrainageBlocked`, `controlledDrainageRetention`, `effectiveDrainageCoefficientMmPerDay`, `dailyTileDrainageMm`, `tileDrainageForSoilWater`, `drainageTrafficabilityGain`, `tileReopensField`.
- Night caller: `settleFieldWeatherAndSoil` (drainage Night effects have a live caller per remediation note).
- Persisted state: `field.drainage`.
- Ledger/NAV: none.

## Notes

No defect found.
