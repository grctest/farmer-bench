# Stage 2 — Seasonal risk

**Design intent.** `lat.md/livestock-systems.md#Predation and barn hygiene` says `predationRisk` combines seeded seasonal draws with decaying control efficacy; the prior audit found the band internal-only.

**Exposed / reachable / functional (fixed).** `PREDATOR_PROFILES` (`predation.ts:24-57`) publishes coyote (peak day 170, spread 90, killP 0.018), fox (90/100, 0.012), raptor (200/120, 0.009, protected) and feral dog (180/150, 0.02). `predationRisk` (`:244-287`) uses a triangular season factor `0.2 + 0.8 * max(0, 1 - |day - peakDay| / spreadDays)` times a seeded `'predation'`-stream draw (`uniform(seed, 'predation', day, phase, 0)`), reduced by installed controls' decaying efficacy (`:275-279`) and multiplied by a disposal carcass factor (`:280-282`), capped at 0.2. `predationRiskView` (`:303-324`) publishes this to tools and is called by `manage_predation action=risk` (`tools/registry/predation.ts:98-102`). The night pass uses the same function (`predation.ts:481`), so the published risk and the realised loss draw share one source.

**Broken / missing.** The view is only available on demand; no observation alert or `buildObservation` field carries the band. `daysToPeak` can be negative after the peak with no indication the band has passed. Risk is capped at 0.2/night but typical values are ~1–2 % (peak killP × season × draw), so guarding has a modest absolute effect.

**Fix.** Surface `predationRiskView` in observation with a `peakPassed` flag; calibrate published kill probabilities against a band that makes guarding economically meaningful on a fixed seed.
