# Stage 5 — Dystocia (v4, seed 1)

**Still-open (CN-04).** `dystociaAtCalving` (`src/farmbench/engine/livestock-husbandry.ts:433-452`) still returns the calm result unless `herd.breedingInputs?.sireBirthWeightKg` is defined (`:447`), and the Night tick gates the call the same way (`src/farmbench/engine/livestock-tick.ts:596-597`). The only setter remains `manage_livestock action=breed` with `sireBirthWeightKg` (`registry-livestock-husbandry.ts:345-362`), which the persona does not use; a bought-bred herd has no sire weight. Buying a bred herd therefore always takes the calm path.

**Partial visibility, not a fix.** `src/farmbench/engine/observe-alerts.ts:895-907` now issues a "days from calving; check colostrum and housing" alert, but it carries no dam-side risk score and no `requires:'assist_birth'` enabling follow-up.

**Agent impact.** The one calving the neonatal agent can actively cover has no modelable risk to justify `assist_birth`, and no alert tells it to prepare. The v3 suggested fix — a dam-side baseline from weight/BCS/health/age when sire weight is absent — was not applied. Source-verified, runtime not re-probed.
