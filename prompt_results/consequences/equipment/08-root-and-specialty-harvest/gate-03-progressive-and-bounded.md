# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | hold past the window, expose to frost, cut off-window |
| Engine | `crop-quality.ts#rootHoldingWindowStatus`, `#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (1/1.8/2.4/3 by protected/warm/wet/frozen), `#rootFrostExposureLossPct` (0.5%/degree, cap 5), `#potatoCellarRotSharePct` (0..60), `#sugarBeetGradeForMeasuredQuality`, `flower-quality.ts#advanceFlowerQuality` (downgrades at 35/65% vase life or 45/25% damage, cull at 0/75%). |
| Clamps | every share above is bounded; grade bands closed. |
| Persistence | lot grade decays in place. |
| Observation | holding-window and cooler alerts. |
| Recovery | cool, cure, sell promptly, cull. |
| Buyer/disposal gate | grade caps the price. |
| Ledger/NAV | write-down. |
| Exact source symbol | `crop-quality.ts#advanceStoredCropQuality` |
| Evidence class | source-verified |

**Verdict: PASS.**
