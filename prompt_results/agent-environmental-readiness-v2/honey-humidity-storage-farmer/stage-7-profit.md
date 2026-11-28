# Stage 7 — Profit (honey-humidity storage)

**Intent.** A fixed-seed 365-day year should reward good storage and punish humid/crystallized honey.

**Source-verified [S].** Profit flows from graded lot sales (`registry-livestock-sales.ts:420,877`) and storage costs (`registry-livestock-bees-storage.ts:80-113`). The published counterfactual registry `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) includes `honey_grade` as a static A/processing patch (`:88-103`) but no weather-driven `honey_storage` lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3: `profitCents` −20,105,289 / −26,548,381 / −13,077,812, all `profitable:false`.

**Findings.**
- **High (F35-01) [S]/[C]** — no published fixed-seed proof that careful storage beats humid/crystallized storage; the generic scripted year is unprofitable and no storage lens exists. **Fix:** add a `honey_storage` careful/control counterfactual driven through `apiaryStorageQuality` with NAV/profit deltas.

**Resolved:** good vs bad storage is mechanically price-relevant (0.4×–1.0× grade multipliers) — the gap is proof-of-profit, not dead mechanics.
