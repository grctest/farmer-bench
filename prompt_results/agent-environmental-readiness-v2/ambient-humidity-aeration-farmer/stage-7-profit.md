# Stage 7 — Profit

**Verdict: mechanically rewarded, unproven at full-season scale.** The counterfactual prices a lot-value/grade delta, but the shipped driver does not run an aeration policy and the reference year loses money on all seeds. **[source-verified] / [committed-artifact]**

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards weather-aware aeration. `lat.md/validity.md` documents the counterfactual harness.

**Current source trace.**
- `runner/lifecycle-drivers-environmental.ts:1026-1032` registers `lotLens('ambient-humidity-aeration-farmer','grain lot storage value',{valueCents:110_000,grade:'US No. 1'},{valueCents:35_000,grade:'sample'},['aerated','humid'])` — a grade delta the engine can emit, but a state transform, not a season policy.
- Real economics: fan cost over ≤24 h per call, dryer cost + fuel ledger, heat dock 0.30, sample 0.15, smoke damage 0.35 (`grade-discounts.ts`).
- `docs/reference/scripted-year-baseline.json`: seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`. **[committed-artifact]**

**Runtime probe.** No full CLI season (`bun` unavailable); artifact values read from the checked-in file.

**What works / gaps.** Local incentives are coherent (cheap fan time vs sample-grade haircut). Gaps: no aeration-policy driver, proxy counterfactual, all reference seeds unprofitable.

**Fix (Medium).** Add a scripted aeration-vs-humid-lot NAV counterfactual using `storageAirForDay` and real `aerateGrainLot` calls, published next to the reference artifact.
