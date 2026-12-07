# Stage: settlement and NAV

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `settledLotPriceCents` | yes | yes | sale outlets | yes | price/refusal | per sale | yes |
| `scoreFarmRun` | yes | yes | end of run | yes | NAV/profit | per run | yes |
| NAV inventory bucket | yes | yes | `computeNav` | **uses book value** | NAV line | per read | yes |

## Trace

- Tool/schema: sale tools call `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`).
- Registration/availability: used by markets, market channels, specialty, logistics, animal enterprises, lease engine and flower enterprise (grep).
- Handler: it resolves grade from persisted truth, applies crop refusal, then `payable = min(lotValuePerUnit, gradeAdjustedMarketPriceCents)` unless a state-derived factor above 1 applies (`market-sale-paths.ts:687-699`). A refusal returns zero price and a disposal (`:583-593`).
- Engine mutation: read-only; the sale caller posts cash and removes the lot.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: lot value is a non-negative safe integer.
- Observation/alert: refusal reason and disposal.
- Ledger/NAV: `computeNav` sums `lot.valueCents` directly into the inventory bucket (`src/farmbench/engine/scoring.ts:565-569`); `scoreFarmRun` (`scoring.ts:1028`) folds that NAV into profit.

## Consequence

Settlement is correct: it pays the lower of book value and the grade-adjusted quote. NAV is not marked to that same authority: it uses the book value. For a flower cull lot the settleable quote is 35% of market while book value stays ~99% (`SPL-01`), so terminal NAV can be materially higher than liquidation value. The same asymmetry exists for any grade whose discount exceeds the ≤5% storage write-down.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
