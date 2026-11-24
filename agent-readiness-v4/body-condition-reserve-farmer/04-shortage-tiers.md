# 04 — Shortage tiers (v4, seed 1)

**Works.** `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare`, `#thirstTierForShare`, and `#waterFreezeFraction` remain live helpers; freeze fractions are applied in the Night tick (`livestock-tick.ts`) and in `reserveQualityReport`. Sequential allocation still spreads usable reserve across head deterministically.

**Still-open (F-04).** The per-head hunger/thirst tier rollup is still only reached from cohort/individual detail — `src/farmbench/engine/livestock-cohorts.ts#rollupCohortsHungerThirst` — which `src/farmbench/engine/run-config.ts:171` selects only for `realism_v1` (herd detail is the standard default). A standard seed-1 run therefore still sees one sufficiency ratio and no worst-tier/affected-head projection. The v3 fix (derive worst tier in `herdStatus` or add a standard-run share alert) was not applied.

**Agent impact.** The agent can see aggregate cover (now correct, F-01) but not which tier a shortage would produce. Source-verified, runtime not re-probed; no fix landed.
