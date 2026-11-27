# Stage 7 — Profit

**Verdict: Mechanically rewarded; no dedicated full-season proof.** The published counterfactual prices the exact `smoke_damaged` downgrade, but the committed reference year is loss-making on all seeds.

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards cooling/drying. `lat.md/validity.md` describes paired careful/neglect lenses.

**Source-verified trace (S).**
- Counterfactual: `runner/lifecycle-drivers-environmental.ts:972-978` registers a `lotLens` for `grain-bin-dust-fire-farmer` with seam `grain lot value`, careful `{valueCents:120_000, grade:'US No. 1'}`, neglect `{valueCents:30_000, grade:'smoke_damaged'}`, arms `['safe-bin','dust-fire']`. This is directly the grade `recordBinEntry` emits, so the lens is not a foreign proxy.
- Economics: 10% value loss + 2% bushel loss per qualifying entry (`bin-entry.ts:314-318`), 0.35 smoke-damage discount (`grade-discounts.ts:43`), plus nightly spoilage (`wetBinSpoilageBu`).
- Reference: `docs/reference/scripted-year-baseline.json` reports seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`.

**Runtime probe (R).** No full CLI season (no `bun`); artifact values read from the committed file.

**What works / gaps.** The lens is well-aligned to the mechanic. Gaps: (1) the lens is a state-transform counterfactual, not a real 365-day "cool and dry" policy run; (2) the shipped reference driver never exercises bin-entry or aeration, so profitability of this edge is unproven; (3) all seeds lose money overall.

**Fix.** Add a scripted/environmental driver that actually dries and aerates a wet lot and compares NAV against a hot-bin control; publish it alongside `docs/reference/scripted-year-baseline.json` as separate evidence (Low/Medium: `runner/lifecycle-drivers-environmental.ts`, `runner/scripted.ts`).
