# Gate 7 — Recoverable at real cost (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Prune | Paid, windowed, annual; clears frost injury (`perennial-blocks.ts:431-475`) | source-verified | Pass |
| Thin | Paid, windowed, annual (`478-521`) | source-verified | Pass |
| Harvest | One real record/year; `ALREADY_HARVESTED` duplicate (`873-882`); `DUPLICATE_LOT` (`884-886`) | source-verified | Pass |
| Sell | Book value with refusal and lien gates (`1001-1124`) | source-verified | Pass |
| Remove | Releases structure, credits salvage (`1193-1272`) | source-verified | Pass |
| Once-only guards | Year-index checks (`446-448,497-499`) | source-verified | Pass |
| No free restoration | A second harvest cannot remove the haircut; lot tags are fixed at harvest (`947-963`) | source-verified | Pass |

## Cost arithmetic (1 acre)
Prune `12,000¢`; thin `18,000¢`; harvest 3 owner-hours; remove 2 owner-hours. Removal salvage
after 12 months ≈ `0.94 × 600,000 = 564,000¢`.

## Gate verdict
**Pass.** Reachable, bounded, charged once; no action restores unhaircut value.
