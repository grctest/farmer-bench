# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated harvest at extreme settings; repeated stony harvest |
| Engine | `harvest.ts#combineLossFromSettings` (rotor loss capped 25%, cracked capped 0.5), `#clampHarvestLossPct`; `machinery-system.ts#applyCombineLoss` (loss = raw - base when calibrated); `machinery.ts#combineRotorLossPct` (cap 12 pct base), `#crackedGrainDockPct` (cap 4 pct); `machinery-system.ts#headerBreakageHazard` (cap 0.25); `soil-grading.ts#stoneDamageProbability` (0.1 per load, cap 0.3). |
| Clamps | every magnitude above is bounded; moisture loss via `harvest-moisture.ts#moistureCoupledHarvestLossPct` (0.4/pt above safe, 0.5/pt below shatter, 0.3/day delay). |
| Persistence | cracked/loss stamps ride the lot. |
| Observation | notice per order/day. |
| Recovery | settings correction before the next pass; drying. |
| Buyer/disposal gate | dockage follows the lot. |
| Ledger/NAV | lot value written once. |
| Exact source symbol | `harvest.ts#combineLossFromSettings`; `machinery-system.ts#applyCombineLoss` |
| Evidence class | source-verified |

**Verdict: PASS** with a magnitude note (F-04-02).
