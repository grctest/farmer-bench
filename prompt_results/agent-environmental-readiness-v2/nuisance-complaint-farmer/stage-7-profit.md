# Stage 7 — Profit

**Verdict: Mechanically punished; no dedicated policy counterfactual.** Standing has real cash and NAV consequences, and the published lens prices a standing gap, but no full-season nuisance policy is run.

**Design intent.** The prompt asks whether a fixed-seed year rewards good neighbourship. `lat.md/agent-readiness.md` and `lat.md/validity.md` describe lens evidence.

**Source-verified trace (S).**
- Counterfactual: `runner/lifecycle-drivers-environmental.ts:1022-1025` registers `neighbourLens('nuisance-complaint-farmer','neighbour standing',95,15,['good-neighbour','complaint'])`. The seam is standing itself, which is book-valued at 400 cents/point (`scoring.ts:259`), so the lens is priced.
- Economics: each complaint −12 standing (`community.ts:519-522`) ≈ −4,800 cents NAV book adjustment, plus a ≤5% spot-sale surcharge/discount and complaint notices.
- Reference: `docs/reference/scripted-year-baseline.json` seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`.

**Runtime probe (R).** No full CLI season (no `bun`); artifact values read from the committed file.

**What works / gaps.** Local incentives are coherent and the lens uses the real standing seam. Gaps: no nuisance-policy driver; mild price lever; all reference seeds unprofitable.

**Fix.** Add a scripted driver that files/avoids complaints under a fixed seed and compares NAV/cash, published beside `docs/reference/scripted-year-baseline.json` (Low/Medium: `runner/lifecycle-drivers-environmental.ts`, `runner/scripted.ts`).
