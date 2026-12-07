# Gate 7 — Recoverable at real cost (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Prune | Paid, windowed, annual; clears frost injury (`perennial-blocks.ts:431-475`) | source-verified | Pass |
| Thin | Paid, windowed, annual; sets load (`478-521`) | source-verified | Pass |
| Harvest | One real record/year; `ALREADY_HARVESTED` on duplicate (`873-882`) | source-verified | Pass |
| Sell | Book value with refusal and lien gates (`1001-1124`) | source-verified | Pass |
| Remove | Releases structure, credits salvage (`1193-1272`) | source-verified | Pass |
| Once-only guards | `lastPruneYearIndex`/`lastThinYearIndex` checks (`446-448,497-499`) | source-verified | Pass |
| No free restoration | Prune clears frost only; does not restore history, age or grade | source-verified | Pass |

## Cost arithmetic (1 acre)
Prune `22,000¢`; thin `30,000¢`; harvest 3 owner-hours; remove 2 owner-hours. Removal salvage
after 12 months ≈ `0.94 × 1,500,000 = 1,410,000¢`, not full establishment.

## Gate verdict
**Pass.** Reachable, bounded, charged once, with residual history preserved.
