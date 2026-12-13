# Stage 5 - Efficacy

Trace control decay and stage-weighted damage through crop quality and harvest; verify a control suppresses only existing loss and never creates damage.

Verdict: **Functional** mechanically, with a hidden driver (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Settlement consumes persisted `field.wildlife`; no separate tool. | source-verified |
| Executed | `src/farmbench/engine/wildlife.ts#controlEfficacy` (`:274-296`) decays `efficacy - elapsed * habituationPerDay` and returns 0 past `persistenceDays`. `#wildlifeDamageRemainingForSpecies` (`:412-432`) takes the best single control, never stacking. `#wildlifeFieldFactor` (`:506-533`) sums `pressure * damagePerAnimalDay * remaining` over vulnerable species, caps at 0.18 and returns 1 when the seam is absent. | source-verified |
| Effective | The factor is passed as the `wildlifeFactor` argument of `src/farmbench/engine/agronomy.ts#fieldPestQuality` (`agronomy.ts:1693`), where `withWildlife(q) = clamp(q * wildlifeFactor)` (`:1035-1036`), and the result feeds stand cumulative quality and harvest. | source-verified |
| Suppression only | `remaining` is in [0,1] and multiplies damage; with no controls it is 1 (full damage), with a control it only reduces the existing sum. A control targeting a species with zero pressure can never create damage (`:541-543` skip). | source-verified |
| Stage-weighted | Damage only accrues while `wildlifeVulnerableOnDay` is true (planted stand, run-day window around the species peak, `:488-504`). | source-verified |
| Hidden driver | The pressure used is `wildlifePressure(seed, clock, field)` (`:523`), the hidden seeded truth, not the agent's sighting. The observation publishes only a noisy estimate or null when stale (`src/farmbench/engine/observe-alerts.ts:3486-3524`). | source-verified |
| Durable | The factor is recomputed each tick from records and the clock; controls expire without mutation. | source-verified |

## Trace

- Per tick: hidden pressure per species -> vulnerable check -> economic pressure floor (`economicThresholdForSpecies`) -> remaining control efficacy -> damage sum -> cap -> factor -> pest quality -> cumulative quality -> harvest value.
- No seam: exact factor 1.
- Seam with stale sighting: damage still accrues; comment at `wildlife.ts:145-148` states this explicitly.
- Sunflower bird exposure: `birdDamagePctForExposure` (`:449-463`) is the same helper harvest and observation use, with netting efficacy read from `wildlifeDamageRemainingForSpecies(field,'crow')`.

## Notes

- The aggregate damage factor is published (`get_wildlife_status.fieldDamageFactor`), so the total loss share is inferable as `1 - factor`; the per-species pressure behind it is not (W-01).
