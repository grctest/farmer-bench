# Feedlot finishing farmer (bought-in feeders) - agent-readiness v6 audit

Fixed setup for this audit: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (no dedicated feedlot scenario), horizon 365 days. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** (current `src/farmbench`) unless labeled historical.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Feeder identity, gain math, ration evaluation/switch loss, the shared sale gate and the no-calving guard are implemented in current source with live callers. Two discipline mechanics are miscalibrated or caller-suppressible (see findings).
- **Economic viability: Not established.** No fixed-seed 365-day feedlot run was executed. Purchase cost, feed cost and finished sale value were compared only as rough source arithmetic; they are not a measured result.

Finding counts: Critical 0, High 0, Medium 2, Low 1.

## Index

| Document | Scope |
| --- | --- |
| [01-feeder-identity.md](./01-feeder-identity.md) | Stage 1: purchase age, opening weight, housing cap |
| [02-gain-math.md](./02-gain-math.md) | Stage 2: gain ceiling, FCR, liveweight, cap |
| [03-ration-discipline.md](./03-ration-discipline.md) | Stage 3: ration completeness, phase, switch penalty |
| [04-sale-gates.md](./04-sale-gates.md) | Stage 4: shared sale gate, processing/auction outlets, settlement |
| [05-no-calving-branch.md](./05-no-calving-branch.md) | Stage 5: breeding authority must not calve feedlot stock |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, exact symbol fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, evidence summary |

## Prior-audit state

- Wave-1 feeder defaults are confirmed resolved in current source: `buyLivestock` derives a feeder age from `FEEDLOT_PURCHASE_WEIGHT_KG = 380` and the published wean floor, and persists the placement weight (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG`).
- The previously open F103-01 (feedlot calving branch) is confirmed resolved: `breedable('feedlot')` is `null` (`src/farmbench/engine/advanced-reproduction.ts#breedable`), `herdBreedingSpecies('feedlot')` is `null` (`src/farmbench/engine/livestock-breeding.ts#herdBreedingSpecies`), `breedingSpeciesForHerd('feedlot')` is `null` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd`), and `advanceHerdGestation` normalizes legacy bred feedlot state without adding calves (`src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`). It is not re-reported as open.
