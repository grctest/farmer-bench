# Flower-zone specialist farmer — agent readiness audit (v6)

**Persona:** zoned flower producer. Per-zone cut counts, units, quality, lot IDs, no bushel fallback, repeat-cut parity.
**Verdict: Partially functional.** Technical support: zone creation, per-zone planting/harvest with cut-numbered lots and bunch units, and flower-specific zone alerts work; the zoned flower harvest still bypasses the cooler holding gate and the planter-parity helper is dead. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted spatial-realism/internals, crops, crop-operations, scheduler, invariants, state-seams, scoring, tool-catalog/tool-plumbing/tool-domains, finance, validity; root `README.md`, `CHANGELOG.md`.
- Trace: `get_management_zones`/`get_zone_detail`/`get_zone_alerts` → `createFieldZones` → `plantZone` → `harvestZone` → lot/inventory/unit gates → sale → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Zone setup | fully functional | [stage-2-zone-setup.md](stage-2-zone-setup.md) |
| 3 | Per-zone planting | fully functional | [stage-3-per-zone-planting.md](stage-3-per-zone-planting.md) |
| 4 | Per-zone cut counts | fully functional | [stage-4-per-zone-cut-counts.md](stage-4-per-zone-cut-counts.md) |
| 5 | Units and quality per zone | fully functional | [stage-5-units-and-quality-per-zone.md](stage-5-units-and-quality-per-zone.md) |
| 6 | Lot IDs and no bushel fallback | fully functional | [stage-6-lot-ids-and-no-bushel-fallback.md](stage-6-lot-ids-and-no-bushel-fallback.md) |
| 7 | Repeat-cut parity | partially functional | [stage-7-repeat-cut-parity.md](stage-7-repeat-cut-parity.md) |
| 8 | Observation, durability, profit | partially functional | [stage-8-observation-durability-profit.md](stage-8-observation-durability-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| FZ-1 | High | Zoned flower harvest stamps no cooler holding record and bypasses `flowerCoolingGate`, which whole-field harvest enforces | `src/farmbench/engine/crop-zones.ts#harvestZone`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| FZ-2 | Medium | `zoneStandPlanterParity` has no live caller (prior ZO-04) | `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` |
| FZ-3 | Low | The prompt's "flower heat branch missing" note is stale: `floweringHeatGroup` routes both flower ids and both rules exist | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` |
| FZ-4 | Low | Zoned flower lot ids use the shared `L-` prefix with the crop id embedded; only whole-field flower lots use `FL-` | `src/farmbench/engine/crop-zones.ts` (lot id at 1365) |

ZO-05 (zone flower alerts with cut count/grade/vase life), ZO-06 (`flower_cull`) and AUD-03 (`buyerStandingBlock`) are resolved. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
