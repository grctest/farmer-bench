# Stage 1 - Orientation

Evidence: source-verified unless labelled. No runtime probe was run.

## What works

- `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts` lines 189-194,
  778-899) reports per-colony health, population, honey, mite load, queen status,
  placement, `sitingHazardFactor`, `driftExposureFactor`, forage, bloom, water and
  winter risk. `get_bee_treatment_guard`
  (`src/farmbench/tools/livestock/bees.ts` lines 19-92) reports mite load, supers,
  withdrawal and forced-treatment condemnation.
- `assess_hive_siting` (`src/farmbench/tools/registry/quotes.ts` lines 1164-1196)
  quotes colony/herd health cost, hazard and drift exposure for a candidate site
  plus the nearest sensitive neighbour.
- Field observation publishes a real drift-geometry readout: wind speed and
  direction, setback, nearest sensitive target, deposition factor and
  `windTowardSensitive` (`src/farmbench/engine/observe-views.ts` lines 797-864).
- Apiary observation publishes placement-based drift geometry with an enabling
  tool (`observe-views.ts` lines 4356-4371; augmentation at lines 698-701).
- Community standing and terms are observable through the community block
  (`observe-views.ts` line 2150,
  `src/farmbench/engine/community.ts#communityObservationBlock` lines 1501+).

## Gaps for an agent

- **No pre-spray hive-exposure preview.** The number the drift roll uses
  (`beeDriftExposureFactor`, wind + jitter + standoff) is computed only inside the
  tick; the published `driftExposureFactor` is a placement/neighbour proxy that is
  not the settlement basis (Low L1, Medium N1).
- **No pollinator-notice readout in the observation.** `manage_sprayer status`
  reports only a count; per-field validity, expiry and scope are invisible
  (Medium N5).
- **The published label pre-flight is fabricated.** `observe.ts` lines 376-455
  hardcode `windMph: 0`, `rateLbPerAcre: 0`, `bloomActive: false` and
  `coloniesForaging: false` on `fields[0]`, so it can report legal while the
  booking gate refuses (Low N8).
- **Hive adjacency is only proxied by the nearest sensitive neighbour.** There is
  no per-hive to per-field distance in the readout; the drift model itself uses a
  fixed placement standoff (Medium N1).

## Verdict

**Exposed and functional for inventory-style orientation** (colony condition,
siting, forage, winter risk, standing), but the spray-coordination facts an agent
needs before acting - live per-hive exposure and notice state - are not on the
public read surface.
