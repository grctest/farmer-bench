# 6 — Calving (prompt 70)

**Verdict: Fully functional at source level** (runtime not re-probed).

Assisted conceptions set the ordinary herd `breeding{status:'bred',daysBred:0,species}`
(sync l.287-294; embryo l.402-411) and thereafter follow the single live path:
`engine/livestock-tick.ts#advanceHerdForTick` calls
`advanceHerdGestation` (l.775) which, night-only
(`engine/livestock-breeding.ts:261`), increments `daysBred` and at
`BREEDING_WINDOWS` gestation (cow 283d, ewe 147d, l.42-44) calves:
`status:'open'`, `head += litter` (fractional litter accumulator preserved,
l.301-311), dairy `lactationDay=0` (l.318), plus a seeded gestation-loss draw
(`gestationLossProbability` l.283, baseline 0.01 + condition/health/disease
uplifts, cap 0.25) that can zero the litter. `recordHerdBirth`
(`engine/livestock-nutrition.ts:407`) is invoked from the same tick (l.1798)
for colostrum/newborn bookkeeping — identical for natural and assisted
pregnancies, exactly once because `daysBred` resets and status reopens.
Embryo-transfer calves inherit donor EPDs via `embryoDonorGenetics`, consumed
at `engine/livestock-cohorts.ts` l.1392 (grep-verified caller).

Horizon consequence (source arithmetic, not a runtime claim): a cow must
conceive by day 365−283 = **82** to calve in-horizon; an ewe by day **218**.
The `forecastOnly` scheduled row from embryo transfer does not drive births.
