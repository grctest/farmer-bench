# Stage 6 - Field payoff (trafficability, work windows, yield, erosion)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Field/work-window reads registered. |
| Reachable | pass | Requires an installed tile system. |
| Executed | pass | `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain`/`#tileReopensField` feed `src/farmbench/engine/soil.ts#isTrafficable`; `src/farmbench/engine/work-windows.ts#assessWorkWindow` consumes the trafficability verdict.
| Effective | pass | `#drainedWaterloggingFactor` improves yield conditions; `#waterwaySedimentLossKgHa` prices erosion; harvest reads the same stand truth.
| Observable / recoverable | pass | Field status reports drainage and trafficability.
| Settled / durable | pass | Gains persist on `field.drainage` and are bounded 0..0.25 by the invariant.
| Repeatable / economical | pass | Per-day recomputation.

## Trace

- Engine: `drainageTrafficabilityGain`, `tileReopensField`, `drainedWaterloggingFactor`, `waterwaySedimentLossKgHa`, `isTrafficable`, `assessWorkWindow`.
- Persisted state: `field.drainage`.
- Ledger/NAV: yield and crop value.

## Notes

No defect found; the payoff reaches real field operations rather than a status field.
