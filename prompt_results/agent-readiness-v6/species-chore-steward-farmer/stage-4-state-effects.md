# Stage 4 - State effects

Goal: verify litter, brooder, egg units, care stamps and health deltas
persist and reach a real consumer.

## Evidence matrix

| Effect | Written | Consumed | Result |
| --- | --- | --- | --- |
| Litter condition | `speciesDetail.litterConditionPct` (`species-husbandry.ts:339-342`) | Night decay and low-litter health penalty (`:951-960`); floor-egg degradation (`:871-875`) | Functional |
| Brooder temperature | `brooderTempC` (`:330-336`) | Night expiry and out-of-band health penalty (`:961-977`) | Functional |
| Egg units / lots | `productUnits` draw and `EGG-CHORE-*` inventory lot (`:375-444`) | `get_species_status` contaminated lots; egg cold-chain Night pass (`:1022-1063`) | Functional |
| Care stamps | `recordCareTask` `bedding`/`foot_trim`/`deworm`/`water` (`:345`, `:448`, `:452`, `:517`) | `careStatus`/`herdIsNeglected` (`care.ts:402-458`) | Functional |
| Health delta | `healthPct` plus `profile.healthDelta` (`:536`) | Herd health reads and sale gates | Functional |

Source-verified. Symbols: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`,
`src/farmbench/engine/care.ts#recordCareTask`, `#careStatus`.

## Notes

- No stamp was found without a consumer for the poultry/ruminant chores.
- `walk_guardian_dogs` has two stamps: `speciesDetail.lastGuardianWalk*`
  (consumed by `guardianHandledFresh` for bite liability) and
  `predation.guardianWalk*` (consumed by `guardianWalkReduction`). The second
  is only written when the dog herd already has a `predation` seam
  (`species-husbandry.ts:465-481`), which is the hidden prerequisite noted in
  stage 6.
