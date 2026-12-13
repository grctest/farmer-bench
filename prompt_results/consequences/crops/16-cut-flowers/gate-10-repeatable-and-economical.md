# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Second-season planting and four cuts; demand settlement; year rollover |
| Handler | `createFlowerCuttingState`, `flowerCutCycleForYear`, `applyFlowerHarvestCompletion` |
| Second season reaches terminal state | Yes: after four in-window cuts the stand is cleared and history written; a fresh stand can be planted next year. But an unfinished one-year stand is not expired and gets a renewed four-cut allowance (CF-01) |
| Guard paths fail safely | Cutting outside the window or after four cuts is refused at booking and re-checked at completion; holding without a serviceable cooler is refused; over-capacity is refused; settlement above headroom is refused |
| Support cost vs viability | Seed, cut labour (worker + PPE), cooler capital/energy, disposal; the per-year seeded demand cap (120–480 bunches) is far below one acre's 12,000-bunch ceiling, so the capped outlet alone cannot absorb a commercial planting |
| Harness faults | None found in source |
| Exact source symbol | `flowerHarvestReady`, `flowerCutCycleForYear` |
| Evidence class | source-verified |

The season is repeatable. The economical seam is the mismatch between the tiny seeded florist-demand cap and the bunch ceiling, plus the second-season cut allowance for a one-year stand.
