# Stage 2 — Seasonal risk

**Question:** are seeded seasonal bands real and visible in the nightly risk?

**Design intent:** `lat.md/livestock-systems.md:111` pins peaks coyote day 170, fox 90, raptor 200, feral dog 180, with kill probabilities 0.018/0.012/0.009/0.02 and a 0.2 risk cap.

**Source-verified mechanics (`src/farmbench/engine/predation.ts`):**
- `:32-65` — `PREDATOR_PROFILES` matches those peaks/spreads/killP/injuryP; raptor `protected: true`.
- `:364-422` — `predationRisk(seed, herd, clock, state)`: for each predator, `season = 0.2 + 0.8 × max(0, 1 - |day-peak|/spread)`, pressure `killP × season × (0.7 + draw×0.6)` on the `predation` stream keyed by `herd.id:predatorId`; the highest pressure wins.
- `:399-413` — controls reduce multiplicatively; `guardian` reduction from assigned guardian herds; legacy `guardian_dog` control ignored.
- `:415-421` — disposal method + uncollected carcasses modulate attractance; final probability clamped to `0.2`.
- Night caller: `:628-639` — `advancePredationNight` rolls `bernoulli(risk.probability, seed, 'predation', day, 'event:<herd.id>', 0)`.

**Assessment:** Fully live, seeded, date-bounded and species-specific; the "seeded seasonal band" claim is source-verified. No dead code: `predationRisk` has both a night caller and a view caller.

**Caveat:** the band in `predationRiskView` is forward-looking, while the observation band is not (F1/F2).
