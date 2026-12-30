# 06 — Standing and yield

`beekeeperFallout`, `beeHazardYieldFactor`, `nearestSensitiveNeighbour`; is standing docked and is the hazard factor passed live colonies?

## What the design says (doc-derived)

- `lat.md/community-welfare.md`: neighbour standing is 0–100 (start 50); complaint kinds include drift; `nearestSensitiveNeighbour` targets the affected neighbour; `communityStandingMultiplier` prices 0.95–1.05 and `communityTermsMultiplier` moves terms away from 50.
- `lat.md/compliance-trade.md`: a drift complaint routes through `recordDriftComplaint`; pollination-contract settlement uses the same state.
- `lat.md/livestock.md` (apiary section) supplies the honey/pollination model.

## Source trace (source-verified)

- `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (line 1128): returns `{standingHit: 12, feeDockShare: 0.25}` when `hivesAdjacent && bloomSpray && !coordinated`, otherwise 0.
- `src/farmbench/engine/bees.ts`:
  - `beekeeperHit += fallout.standingHit` (line 1337).
  - At the end of the tick, `complaints = Math.max(1, Math.round(beekeeperHit / 12))`, and `recordNeighbourComplaint` is called on the first `beekeeper` neighbour (lines 2122–2133). `recordNeighbourComplaint` docks 12 when no detail is passed (`community.ts:828–829`).
  - `BEEKEEPER_FALLOUT` notice is emitted (line 2168).
  - Pollination-contract settlement uses `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage * settlementRiskFactor` (bees.ts:1900).
- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` (line 1151) includes `beekeeper`, `water_body`, `town`, and `sensitiveCrop` within the drift radius.
- `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (line 2262): returns `0.88` if `sprayedAtBloom && coloniesForaging`, else `1`.
- `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor` (line 262):
  - `bloomSpray` = any spray in the harvest's spray list where `productMode(productId) === 'insecticide'` and `growthStageAtApplication?.toLowerCase() === 'flowering'`.
  - `coloniesForaging = state.apiary.some(entry => entry.colony.population > 0 && (foragingColonyIds.size === 0 || foragingColonyIds.has(entry.colony.id)))`.
  - returns `{factor: beeHazardYieldFactor(...), beeHazardLoss: bloomSpray}`.
  - Both harvest paths fold it into `diseaseFactor *= beeHazard.factor` (`crop-completion-harvest.ts:1297`, `crop-zone-commit.ts:657`).
- `harvestPollinationValueFactor` (crop-completion-harvest.ts:224) uses `effectiveHives(state.apiary, foragingColonyIds)` which scales by `population / HIVE_POPULATION_REFERENCE * healthPct/100 * placementFactor` (`bees.ts:876`).

## Runtime probe (seed `1`)

- `beekeeperFallout({hivesAdjacent:true, bloomSpray:true, coordinated:false})` → `{standingHit:12, feeDockShare:0.25}`; with `coordinated:true` → `0/0`.
- Apiary tick with uncoordinated bloom spray: beekeeper standing `50 -> 38`, fallout notice emitted; 30-day careless run took standing `50 -> 0` with 5 `BEEKEEPER_FALLOUT` notices (12 points each, clamped at 0).
- `harvestBeeHazardFactor` with a live colony (`population: 20000`) + flowering insecticide → `{factor: 0.88, beeHazardLoss: true}`.
- `harvestBeeHazardFactor` with no colonies → `{factor: 1, beeHazardLoss: true}`.

## What works

- Standings are docked through the shared complaint path (`recordNeighbourComplaint`), so the effect is persisted and replayable.
- `beekeeperFallout` feeds both the standing hit and the 25% pollination-contract fee dock.
- `beeHazardYieldFactor` is passed **live** colony state in both harvest paths (`population > 0`), not a placeholder or hard-coded boolean.
- Effective hive count scales with health/population, so poisoning reduces later pollination yield.

## What is broken or missing for an AI agent

1. **[Medium] `beeHazardYieldFactor` is a flat 0.88 boolean.** It ignores how many hives exist, how far they are, how much honey-bearing colony there is, and whether a pollinator notice was filed. One colony or ten gives the same 12% loss; a notice does not change it. Fix: pass `effectiveHives`, `placement`/seam proximity, and `pollinatorNoticeActive` into the factor, and scale or grade the loss. At minimum gate on the same live-hive set used by the flowering tick (`effectiveHives`).
2. **[Medium] `beekeeperFallout` is only applied to the first `beekeeper` neighbour.** `state.neighbours?.find(n => n.kind === 'beekeeper')` is used (bees.ts:2119), not `nearestSensitiveNeighbour` or all beekeepers. A farm with multiple beekeeper neighbours, or none (then `beekeeperHit` is silently dropped), behaves inconsistently. Fix: target `nearestSensitiveNeighbour(state)` if it is a beekeeper, else file the standing hit against every beekeeper neighbour (or record a farm-level beekeeper relationship).
3. **[Medium] The standing hit is re-derived as `round(beekeeperHit / 12)` rather than using the returned `standingHit` value.** If `beekeeperFallout` ever returns a non-12 hit, the complaint path ignores it. Fix: use `recordNeighbourComplaint` with `kind: 'drift'` and `magnitude` derived from `standingHit`, or add a dedicated `recordBeekeeperFallout` writer.
4. **[Low] `nearestSensitiveNeighbour` ignores hives.** It is used for wind direction and distances but never consults the farm's `apiary`/`apiarySeams`, so the "sensitive neighbour" and the "adjacent hives" are separate concepts in the model.

## Evidence

- `source-verified`: `apiary-quality.ts#beekeeperFallout`, `bees.ts` (fallout accumulation, complaint conversion, contract settlement), `community.ts#recordNeighbourComplaint/#nearestSensitiveNeighbour`, `crop-quality.ts#beeHazardYieldFactor`, `crop-completion-harvest.ts#harvestBeeHazardFactor/#harvestPollinationValueFactor`, `crop-zone-commit.ts` bee hazard fold-in, `bees.ts#effectiveHives`.
- `runtime-probed` (seed 1): pure `beekeeperFallout`, apiary standing drop, 30-day cumulative standing, harvest factor with/without live colonies.

## Fix (exact)

- `crop-quality.ts#beeHazardYieldFactor`: extend input with `effectiveHives` and `coordinated` — for example return a bounded factor from `1 - 0.12 * min(1, effectiveHives) * (coordinated ? 0.5 : 1)` (or keep 0.88 as the max risk and scale down).
- `crop-completion-harvest.ts#harvestBeeHazardFactor`: compute `effectiveHives(state.apiary, foragingColonyIds)` and pass it plus `pollinatorNoticeActive(state, fieldId, clock)` into the factor; use the same live-colony filter (`population > 0 && healthPct > 0`).
- `bees.ts:2119–2133`: use `nearestSensitiveNeighbour(state)` when it is a beekeeper, otherwise all `kind === 'beekeeper'` neighbours; pass `fallout.standingHit` into the complaint magnitude.
