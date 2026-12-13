# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Second-season planting and three cuts; settlement; rollover |
| Handler | `createFlowerCuttingState`, `flowerCutCycleForYear`, `applyFlowerHarvestCompletion` |
| Second season terminal state | Yes for a fully cut stand (third cut clears it and writes history). An unfinished one-year stand is not expired and renews (OS-01) |
| Guard paths | Cut outside window/after three cuts refused at booking and completion; hold without cooler or over capacity refused; settlement above cap refused |
| Support cost vs viability | Seed, cut labour with PPE, cooler capital/energy, disposal; seeded demand cap (120–480 bunches) is far below the 5,400-bunch/ac ceiling, so commercial volume needs the direct channels |
| Harness faults | None found |
| Exact source symbol | `flowerHarvestReady`, `flowerCutCycleForYear` |
| Evidence class | source-verified |
