# 04 — Colony poisoning

`spray_adjacent` exposure in `createApiarySystem`; does it actually damage colony strength and honey gain?

## What the design says (doc-derived)

- `lat.md/compliance-trade.md` says sprayer-hygiene notices are part of the seam and that `manage_sprayer` exposes `notify`; `lat.md/community-welfare.md` says drift complaints dock standing.
- The authoring note states the "persisted notice with real damage suppression and live colony passing" is resolved.

## Source trace (source-verified)

- `src/farmbench/engine/bees.ts#createApiarySystem` (line 1153) runs per tick:
  - Finds the active spray order or one completed at `completedClock.ticks` (lines 1185–1192).
  - Computes `driftExposure = beeDriftExposureFactor({...sourceFieldId: sprayFieldId, placement: entry.placement})` (lines 1296–1305).
  - On `driftExposure > 0 && activeSprayOrder && lastDriftExposureOrdinal !== currentDayOrdinal && !coordinated && seeded roll < spray_drift_exposure_probability`, sets `driftHealthLoss = rules.spray_drift_health_loss_points` (default 5) and adds `beekeeperFallout(...).standingHit` (lines 1307–1338).
  - Applies `healthPct = max(0, healthPct - driftHealthLoss)` (lines 1436–1441).
  - `sitingHazard = siting?.hazardFactor ?? (entry.placement === 'spray_adjacent' ? 0.15 * driftExposure : 0)`; nectar flow is multiplied by `(1 - sitingHazard)` (lines 1340–1413).
  - `beekeeperHit` is converted into neighbour complaints at `recordNeighbourComplaint` (line 2122) and a `BEEKEEPER_FALLOUT` notice (line 2168).
- `src/farmbench/engine/bees.ts#BEE_DRIFT_STANDOFF_M` (line 201) and `#beeDriftExposureFactor` (line 208) define placement standoffs and seeded wind geometry.
- `src/farmbench/engine/crop-operations.ts` lines 1098–1117: `bloomWithoutNotice = state.apiary.length > 0 && stage === 'flowering' && !pollinatorNoticeActive(...)`; efficacy is multiplied by `0.9` when true (a second real coordination consequence).

## Runtime probe (seed `1`)

A single apiary tick at day 101 with a spray order on `F-001` and a `spray_adjacent` colony (deterministic drift probability 1):

| Variant | Health | Beekeeper standing | `BEEKEEPER_FALLOUT` |
|---|---|---|---|
| Uncoordinated | `77 -> 72.906` | `50 -> 38` | yes |
| Coordinated (notice on `F-001`) | `77 -> 78` | `50 -> 50` | no |
| Notice on `F-001`, colony seamed to `F-002` | `77 -> 72.906` | `50 -> 38` | yes (**bug**) |

Honey gain over 4 ticks (day 130, near-bloom vs spray-adjacent):
- no spray, `spray_adjacent`: 0.094 kg/hive
- spray active, `spray_adjacent`, no notice: 0.087 kg/hive
- spray active, `spray_adjacent`, notice: 0.087 kg/hive

The nectar-flow cut comes from `sitingHazard` and is **not** suppressed by the notice; only the acute health loss is.

## What works

- `spray_adjacent` placement is real and consequential: drift damages colony health (5 points per seeded exposure), and the same exposure reduces that tick's nectar flow.
- A valid pollinator notice suppresses the acute health loss and the beekeeper fallout.
- The `BEEKEEPER_FALLOUT` notice and friend-standing dock both fire on the uncoordinated path.

## What is broken or missing for an AI agent

1. **[High] Coordination is checked against the colony's seam field, not the sprayed field.** In `createApiarySystem` (bees.ts:1288–1292):
   ```
   const sprayFieldId = sprayOrder?.fieldId;
   const targetFieldId = seam?.fieldId ?? sprayFieldId;
   const coordinated = targetFieldId !== undefined && pollinatorNoticeActive(state, targetFieldId, completedClock);
   ```
   When the colony has an `apiarySeams` link to `F-002`, notifying the actually sprayed `F-001` is ignored (probe row 3). Conversely, a stale notice on `F-002` would count as coordination for a spray on `F-001`. Fix: `const noticeFieldId = sprayFieldId ?? seam?.fieldId;` and/or require notice on the sprayed field.
2. **[Medium] Notice does not suppress the nectar-flow penalty.** `sitingHazard` is multiplied into `nectarFlow` regardless of `coordinated`. A notified agent still takes a honey-gain cut on every spray day (0.087 vs 0.094 in the probe). If the design is "dawn timing / least-toxic choice" the coordination should also moderate the nectar cut, or the contract should state clearly that only health/standing are covered.
3. **[Medium] The honey penalty is small relative to the health/standing penalty.** Over a 30-day bloom-spray window, cumulative honey at day 240 changed by ~0.03 kg/hive (~0.5%) while standing fell 50 → 0 and 5 fallout notices fired. An agent optimizing net asset value sees little honey reason to coordinate; the standing and contract fee are the real levers.
4. **[Low] Dead colonies are still counted by `state.apiary.length > 0`** in the efficacy cut (`crop-operations.ts:1099`) and in the label checks. A zero-population colony should not trigger a foraging hazard.

## Evidence

- `source-verified`: `bees.ts#createApiarySystem/#beeDriftExposureFactor/#BEE_DRIFT_STANDOFF_M`, `crop-operations.ts` bloomWithoutNotice, `sprayer-hygiene.ts#pollinatorNoticeActive`.
- `runtime-probed` (seed 1): health/standing changes for coordinated, uncoordinated and wrong-field-notice variants; honey delta by variant.

## Fix (exact)

- `bees.ts:1289`: change `const targetFieldId = seam?.fieldId ?? sprayFieldId;` to prefer `sprayFieldId`, and compute `coordinated` against it. If the design wants seam-based coordination, union the fields explicitly instead of preferring the seam.
- `bees.ts:1340–1413`: gate (or scale) the `sitingHazard` with `coordinated` if the notice is meant to represent adjusted timing.
- `crop-operations.ts:1099`: use a live colony filter (`entry.colony.population > 0 && entry.colony.healthPct > 0`) instead of `state.apiary.length > 0`.
