# Stage 5 — Nightly losses

**Design intent.** `lat.md/livestock.md#Herds` describes nightly mortality checks; `lat.md/labor-system.md` (Night passes) settles them once per day.

**Exposed / reachable / functional.** `advancePredationNight` (`predation.ts:448-559`) runs each Night via `runNightDomainPasses` in both hired-labour and owner-only paths (`labor-system.ts:558`). It calls `predationRisk` (`:481`), posts bounded `kill` events with the death movement ledger so disposal clocks still see them, and applies head loss, injury and health effects (`:497-553`). Event ids and notices are seeded on the `'predation'` stream (`core/rng.ts`), so replay is deterministic (`lat.md/simulation#Determinism`). Disease introduction from the same seam is applied at `livestock-tick.ts:694`; the disease event flag path additionally enters `advanceHerdForTick`.

**Broken / missing.** Realised losses are modest at typical bands (peak ~1.8 % killP × season × 0.7–1.3 draw, capped 0.2), and the disease link is a small multiplier, so an unguarded herd's annual loss may be a few head. Losses do not write down terminal NAV: `collectRawSums` uses fixed `herd.valueCents` (`scoring.ts:392-395`), so the main effect is lost future product revenue. The `fox_raid` head-loss gate specifically remains unreachable because `herd.housing` cannot be set to `range` through the public schema (stage 3).

**Fix.** Scale herd NAV with surviving head; make the housing lever expressible; calibrate the predation loss band so guarding has a visible score effect on a fixed seed.
