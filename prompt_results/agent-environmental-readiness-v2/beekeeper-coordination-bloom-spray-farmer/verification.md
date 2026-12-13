# Verification - beekeeper coordination and bloom spray

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `application-constraints.ts#pollinatorAllowed` | Live, coarse inputs | 447-457; label `bloomRestricted` (232, 675-758) and conditions from `work-order-label-checks.ts` 174-175 |
| `application-constraints.ts#driftOffTarget` | Live | 463-471; called at 531-537, 1495 |
| `bees.ts#createApiarySystem` spray-adjacent exposure | Applied | 1210-1255 (drift roll, 5 health points, coordinated suppression), 1528-1549 (siting hazard, value) |
| `apiary-quality.ts#beekeeperFallout` | Docks standing indirectly | 1009-1026 returns hit 12 / dock 0.25; `bees.ts` 1929-1943 converts to a beekeeper complaint (`community.ts` 650-678, -12) and 1707-1749 docks the contract fee |
| `crop-quality.ts#beeHazardYieldFactor` | Live but flat | 2040-2047; caller `crop-completion-harvest.ts` 1084-1099 passes a boolean derived from live colonies |
| `sprayer-hygiene.ts#notifyPollinators` | Real record, not a no-op | 775-810; consumed by `pollinatorNoticeActive` 867-884 in `bees.ts` 1207-1209 and 1707-1727 |
| `observe.ts#buildObservation` spray/coordination surface | Partial | `driftGeometry` and apiary alerts (`observe-views.ts` 3698-3748, 4414); no notice/foraging readout |
| `input-schema-fallbacks.*` | Present | `coloniesForaging` is an accepted key for spray tools (863, 1446); `manage_sprayer` exposes the `notify` action (`registry/sprayer-hygiene.ts` 136-167) |

## Explicit checks

- Notices as coordination: they suppress drift health loss and the fee dock,
  so not notice-only; they do not change legality or timing (F36-03).
- Bee-hazard factor: receives live colony state, but only as a boolean, and it
  prices crop yield, not bee outcomes (F36-02).
- `get_bee_treatment_guard`: not a current symbol; treatment guard state is in
  `manage_bees treat` refusals and `get_apiary_quality` mite dynamics.
