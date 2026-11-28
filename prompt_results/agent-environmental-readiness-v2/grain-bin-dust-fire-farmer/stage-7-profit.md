# Stage 7 — Profit

**Verdict: mechanically rewarded; no dedicated full-season proof.** The published counterfactual prices the exact `smoke_damaged` downgrade, but the committed reference year is loss-making on all seeds. **[source-verified] / [committed-artifact]**

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards cooling/drying. `lat.md/validity.md` describes paired careful/neglect lenses.

**Current source trace.**
- `runner/lifecycle-drivers-environmental.ts:972-978` registers a `lotLens` for `grain-bin-dust-fire-farmer` on `grain lot value`, careful `{valueCents:120_000, grade:'US No. 1'}`, neglect `{valueCents:30_000, grade:'smoke_damaged'}`, arms `['safe-bin','dust-fire']` — the exact grade this engine emits.
- Economics: 10% value + 2% bushel loss per qualifying entry (`bin-entry.ts:314-318`), 0.35 smoke discount (`grade-discounts.ts:43`), nightly spoilage (`wetBinSpoilageBu`).
- `docs/reference/scripted-year-baseline.json`: seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`. **[committed-artifact]**

**Runtime probe.** No full CLI season (`bun` unavailable); artifact values read from the checked-in file.

**What works / gaps.** The lens is well-aligned. Gaps: it is a state-transform counterfactual, not a 365-day "cool and dry" policy run; the shipped driver never exercises bin entry or aeration; all reference seeds lose money overall.

**Fix (Medium).** Add a scripted/environmental driver that dries and aerates a wet lot and compares NAV to a hot-bin control, published as separate evidence beside the reference artifact.
