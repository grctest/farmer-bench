# Stage 4 — Colony poisoning (beekeeper coordination)

**Status: working, but narrowly triggered.** `spray_adjacent` exposure damages colony health and honey gain; other adjacent placements are exempt.

## Design intent

`lat.md/compliance-trade.md#Sprayer hygiene and changeover` and prompt §3.4 ask whether `spray_adjacent` exposure in `createApiarySystem` actually damages colony strength and honey gain.

## What works

- The drift roll in `createApiarySystem` (`src/farmbench/engine/bees.ts:877-907`) requires `(placement === 'spray_adjacent' || siting?.code === 'SITING_SPRAYER_ROUTE') && activeSprayOrder && !coordinated && no prior exposure today && seeded roll < driftProbability`.
- On a hit, `driftHealthLoss = rules.spray_drift_health_loss_points` (5 points from `apiary.json:30`) is subtracted from colony health (`bees.ts:981-986`), and `beekeeperFallout` accumulates `standingHit` (`:898-906`).
- Siting hazard also reduces nectar and forage independently (`assessHiveSiting('spray_adjacent')` → `colonyHealthPerDay 0.375`, `hazardFactor 0.15×proximity`; `apiary-quality.ts:651-660`), applied at `bees.ts:908-972, 987-1018`.
- A `BEEKEEPER_FALLOUT` notice is emitted (`bees.ts:1456-1475`) and `recordNeighbourComplaint` docks the beekeeper neighbour's standing (`:1408-1426`), which NAV prices (`scoring.ts:330-341`).

## What is broken / missing

- Poisoning is gated on the literal `spray_adjacent` label or `SITING_SPRAYER_ROUTE` seam. A hive placed `near_bloom` on the actually-sprayed field (same field id) with no `siteKind` gets no drift roll and no poisoning.
- The seeded drift probability is small (`0.1 × deposition × proximity`), so even a correctly placed hive may escape damage in a given season.

## How to fix

Derive adjacency from the sprayed field's geometry/distance to the hive seam regardless of placement label, and make the drift probability at least partly deterministic for a documented "spray at full bloom beside hives" case.
