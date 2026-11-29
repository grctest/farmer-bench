# Stage 5 — Wet-grain risk

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | Night `market-system.ts#createMarketSystem`; storage alerts | live Night caller | source-verified |
| Reachable | staged/stored lots in state | state-derived | source-verified |
| Executed | `storage-logistics.ts#advanceWetHoldingClocks:405` | runs at Night | source-verified |
| Effective | `drying.ts#mycotoxinRiskIndex/#grainNightShrinkLoss`; `storage-logistics.ts#siloHeatingRisk:603` | one-time shrink/capacity effect | source-verified |
| Observable | warnings precede loss | source-verified |
| Settled | shrink quantity/value posts once | source-verified |
| Repeatable | dried lot not billed elevator drying again | source-verified |

## Complete trace

`createMarketSystem` Night pass calls `advanceWetHoldingClocks`, bin prep/mixing, and shrink helpers; staged and stored lots are handled differently, with warm/wet warnings emitted before loss. A dried lot carries persisted moisture so elevator drying is not charged twice. No source-verified finding.
