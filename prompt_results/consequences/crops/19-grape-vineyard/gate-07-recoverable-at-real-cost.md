# Gate 7 — Recoverable at real cost (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Prune | Paid, windowed, once per year (`perennial-blocks.ts:431-475`); clears frost injury stamp (`456-472`) | source-verified | Pass |
| Thin | Paid, windowed, once per year; sets load (`478-521`) | source-verified | Pass |
| Harvest | One real record per year; `ALREADY_HARVESTED` on duplicate (`873-882`) | source-verified | Pass |
| Sell | Book value, refusal and lien gates (`1001-1124`) | source-verified | Pass |
| Remove | Releases structure, credits resale salvage (`1193-1272`) | source-verified | Pass |
| Bounded once-only | Prune/thin guard `lastPruneYearIndex === yearIndex` / `lastThinYearIndex === yearIndex` → `PRECONDITION_FAILED` (`446-448,497-499`) | source-verified | Pass |
| No free restoration | Prune clears frost injury but does **not** restore lost yield history, age or grade; harvest recomputes from current factor | source-verified | Pass |

## Cost arithmetic (1 acre)
- Prune `28,000¢`; thin `26,000¢`; harvest owner hours `3`; remove `2` owner hours.
- Removal salvage after 12 months wear ≈ `0.94 × 2,200,000 = 2,068,000¢`, not full establishment.

## Gate verdict
**Pass.** Every recovery is reachable, charged once, and bounded; no action restores full grade
or establishment value for free.
