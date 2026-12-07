# Gate 7 — Recoverable at real cost (cherry orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Prune | Paid, windowed, annual; clears frost injury (`perennial-blocks.ts:431-475`) | source-verified | Pass |
| Thin | Paid, windowed, annual (`478-521`) | source-verified | Pass |
| Harvest | One real record/year; `ALREADY_HARVESTED` duplicate (`873-882`) | source-verified | Pass |
| Sell | Book value with refusal and lien gates (`1001-1124`) | source-verified | Pass |
| Remove | Releases structure, credits salvage (`1193-1272`) | source-verified | Pass |
| Once-only guards | Year-index checks (`446-448,497-499`) | source-verified | Pass |
| No free restoration | Prune clears frost only; no history/age/grade reset | source-verified | Pass |

## Cost arithmetic (1 acre)
Prune `26,000¢`; thin `28,000¢`; harvest 3 owner-hours; remove 2 owner-hours. Removal salvage
after 12 months ≈ `0.94 × 2,000,000 = 1,880,000¢`.

## Gate verdict
**Pass.** Reachable, bounded, charged once. Note the only recovery that monetises within the
horizon is removal (salvage), not harvest.
