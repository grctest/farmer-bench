# Stage 7 — Profit

**Verdict: Mechanically rewarded, unproven at full-season scale.** The counterfactual prices a grain-lot value/grade delta, but the shipped driver does not run an aeration policy and the reference year loses money on all seeds.

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards weather-aware aeration. `lat.md/validity.md` documents the counterfactual harness.

**Source-verified trace (S).**
- Counterfactual: `runner/lifecycle-drivers-environmental.ts:1026-1032` registers a `lotLens` for `ambient-humidity-aeration-farmer` on `grain lot storage value`, careful `{valueCents:110_000, grade:'US No. 1'}`, neglect `{valueCents:35_000, grade:'sample'}`, arms `['aerated','humid']`. It prices a grade delta the engine can actually emit, but as a state transform rather than a season policy.
- Real economics: fan cost `AERATION_FAN_COST_CENTS_PER_HOUR = 120` (`tools/registry/storage.ts:108`) over ≤24 h per call, dryer cost + fuel ledger (`drying.ts#dryingCostCents:74`, `#dryerBatchFuelGallons:538`), heat dock 0.30, sample 0.15 and smoke damage 0.35 (`grade-discounts.ts:43-51`).
- Reference: `docs/reference/scripted-year-baseline.json` seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`.

**Runtime probe (R).** No full CLI season (no `bun`); artifact values read from the committed file.

**What works / gaps.** Local incentives are coherent (cheap fan time vs sample-grade haircut). Gaps: no published aeration-policy driver; proxy counterfactual; all reference seeds unprofitable.

**Fix.** Add a scripted aeration-vs-humid-lot NAV counterfactual that uses `storageAirForDay` and real `aerateGrainLot` calls, and publish it next to the reference artifact (Low/Medium: `runner/lifecycle-drivers-environmental.ts`, `runner/scripted.ts`).
