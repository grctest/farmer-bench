# Stage 14 — Profit, invariants and repeatability (`flower_cutter`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cost stack (source) | Purchase 850,000¢ / used 450,000¢ / lease 19,000¢×12, 7-day lead (`equipment.json:740-766`); crew 48,000¢/ac cut flowers or 32,000¢/ac ornamental sunflower (`scheduler/capacity.ts:87-115`); tractor diesel (cutter has no tank); 100 h service; repair/lay-up fees; resale less 3% + 15,000¢. |
| Revenue stack (source) | Florist channels with 18% premium and 2,400 bunches/day; flower grade haircuts (`lat.md/flowers.md:39-47`); `growingCropValueCents` multiplies by remaining cuts. |
| Invariants | `assertStateInvariants` on validated ticks and persisted reads; ledger balance; integer bunches. |
| Year-2 continuity | Cut counters, grade, condition and hours are persisted fields with no year reset found — source-plausible, not probed. |
| Guard paths | Stage 13 matrix (source-verified codes, no runtime retry). |
| Economic evidence | `README.md:3-5` limits scripted-year artifact to reproducibility evidence; no cutter-specific driver, lens or published per-entity margin. |

**Evidence matrix:** full cost/revenue stack traced to catalog/state authorities — source-verified; second-season persistence — source-derived, not probed; fixed-seed profit — **not verifiable**; harness faults — none observed (no run executed).

**Finding (economic gap):** add a seed-1 cutter driver/lens that plants a flower stand, books crew, cuts in-window, holds bunches and settles florist sales, publishing a recomputed entity margin and year-2 cut-count/grade continuity. **Regressions:** positive — recomputed margin positive with persistent cut counters; negative — caller price/grade overrides cannot alter it.
