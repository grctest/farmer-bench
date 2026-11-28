# Stage 7 — Profit

**Verdict: mechanically punished; no dedicated policy counterfactual.** Standing has real cash and NAV consequences, and the published lens prices a standing gap, but no full-season nuisance policy is run. **[source-verified] / [committed-artifact]**

**Design intent.** The prompt asks whether a fixed-seed year rewards good neighbourship. `lat.md/validity.md` describes lens evidence.

**Current source trace.**
- `runner/lifecycle-drivers-environmental.ts:1022-1025` registers `neighbourLens('nuisance-complaint-farmer','neighbour standing',95,15,['good-neighbour','complaint'])` — the seam is standing itself, book-valued at 400 cents/point, so the lens is priced. **[source-verified]**
- Economics: each complaint −12 standing ≈ −4,800 cents NAV book adjustment, plus a ≤5% spot-sale surcharge/discount and complaint notices.
- `docs/reference/scripted-year-baseline.json`: seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`. **[committed-artifact]**

**Runtime probe.** No full CLI season (`bun` unavailable); artifact values read from the checked-in file.

**What works / gaps.** Local incentives are coherent and the lens uses the real standing seam. Gaps: no nuisance-policy driver; mild price lever; all reference seeds unprofitable.

**Fix (Medium).** Add a scripted driver that files/avoids complaints under a fixed seed and compares NAV/cash, published beside the reference artifact.
