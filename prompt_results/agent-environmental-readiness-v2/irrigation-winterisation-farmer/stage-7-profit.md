# Stage 7 — Profit

**Verdict: Mechanically rewarded, but not proven at season scale.** The close-out is 6,000 cents vs a 65,000-cent avoided burst, but the published fixed-seed year is unprofitable on all seeds and the dedicated counterfactual is a proxy.

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards timely close-out. `lat.md/validity.md` and `lat.md/agent-readiness.md#Counterfactual lens coverage` describe paired careful/neglect lenses.

**Source-verified trace (S).**
- Economics: `WINTERISATION_COST_CENTS = 6_000` vs `BURST_PIPE_REPAIR_COST_CENTS = 65,000` and a 21-day irrigation outage (`water-rights.ts:656,659,662`); the contract is documented in `lat.md/land-water.md#Irrigation hazards and frost`.
- Counterfactual: `runner/lifecycle-drivers-environmental.ts:979-985` registers `irrigation-winterisation-farmer` as a **`soilLens`** with published seam `soil.waterMm + N` and arms `['winterised','burst']` — it is a proxy, not the burst fee or the 21-day outage. So the paired NAV/cash delta does not price this lens' own mechanic.
- Reference: `docs/reference/scripted-year-baseline.json` reports seed 1 `profitCents: -20,105,289`, seed 2 `-26,548,381`, seed 3 `-13,077,812`, all `profitable:false` over 365 days / 1 year. This contradicts `lat.md/agent-readiness.md:89` which claims seed 3 profitable at +1,315,119 cents — that doc line is stale relative to the committed artifact.

**Runtime probe (R).** No full 365-day run (no `bun`); artifact values are read from the committed JSON, not produced by this audit.

**What works / gaps.** The local counterfactual is economically strict (10.8× cost ratio) and the whole loop settles cash. Gaps: (1) proxy lens means no direct profitability proof; (2) reference year is loss-making, so a winterisation-only strategy cannot be shown profitable by the shipped driver; (3) doc/artifact drift on profitability flags.

**Fix.** (1) Add a priced lens that arms `winterise_irrigation` vs a skipped-close-out Night burst and reads `nav`/`cash` (`runner/lifecycle-drivers-environmental.ts`, `lensMetric`); (2) update `lat.md/agent-readiness.md` profitability figures to match `docs/reference/scripted-year-baseline.json` (doc-only change, not made by this audit).
