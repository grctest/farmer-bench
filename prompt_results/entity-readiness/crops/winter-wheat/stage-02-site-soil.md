# Stage 2 - Site and soil: best and worst ground

## Stage question

Does the winter-wheat decision path read and disclose the ground it does best and worst on: soil class, pH sufficiency, trafficability and its reason, compaction, stone load, per-field rain/hail variation, mulch/no-till residue credit, rotation pathogen pressure and quality bonus, stubble handling, and overwinter frost-heave/winterkill exposure?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Field reads are published through `get_field_status` (`src/farmbench/tools/registry/observability.ts:460`); soil helpers are engine-side. |
| Reachable | Pass | Soil state exists on the opening field (`src/farmbench/engine/scenario.ts:705-716`, `startingSoil`). |
| Executed | Pass on the field-stand path; partial on the zoned path | `isTrafficable`, `phQualityFactor`, `soilClassYieldMultiplier`, compaction and rotation factors are consumed by the field agronomy/planting path; the zone stand advance consumes none of them. |
| Effective | Partial | Physical/quality factors change field-stand outcomes. Zone stands get `soilClassMultiplier: 1` and no pH/water/nutrient channel. |
| Observable & recoverable | Partial | `get_field_status` publishes soil, trafficability, zone summary, frost damage and frost risk for the field stand; it does not publish a winter-heave or winterkill-exposure readout, and zone rows carry no stage/vernalization. |
| Settled & durable | Pass | Soil is persisted state with invariants (`src/farmbench/engine/state/invariants.ts#assertSoils`). |
| Repeatable & economical | N/A | Stage economics are Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Soil class yield multiplier is read at planting | `src/farmbench/engine/crop-completion.ts:810` (`soilClassYieldMultiplier(field.soilClass)`) | source-verified | Field path only |
| Zone planting hardcodes soil-class multiplier | `src/farmbench/engine/crop-zones.ts:498`, `540` | source-verified | Zone path ignores soil class |
| pH sufficiency is priced in growth | `src/farmbench/engine/agronomy.ts:2012` (`phQualityFactor(cropNutrients.soil.ph)`) | source-verified | Field stand only |
| Trafficability gates fieldwork and GDD | `src/farmbench/engine/soil.ts:677-...` (`isTrafficable`), `src/farmbench/engine/agronomy.ts:1403`, planting gate `src/farmbench/tools/registry-work-order-planting.ts:797`, `1744` | source-verified | Confirmed |
| Trafficability reason is disclosed | `src/farmbench/engine/soil.ts:464` (`soilTrafficabilityReason`), tool data `FIELD_NOT_TRAFFICABLE` | source-verified | Confirmed |
| Compaction drags physical quality | `src/farmbench/engine/agronomy.ts:1750-1770` (`physicalQuality` uses `settledTillage.compaction`) | source-verified | Field stand |
| Stone load docks harvest | `src/farmbench/engine/crop-completion-harvest.ts:692-698`; rock ingestion `harvest.ts:517` | source-verified | Whole-field harvest |
| Per-field rain/hail variation | `src/farmbench/engine/weather.ts#weatherForField`, `hailSwathIntensity`, `hailDamageForField` consumed in `agronomy.ts:1690-1745` | source-verified | Confirmed |
| `MULCH_BONUS_CROPS` includes `winter_wheat` | `src/farmbench/engine/timing-curves.ts:1141-1150` | source-verified | Confirmed |
| Mulch credit reaches settlement | `src/farmbench/engine/crop-completion.ts:980-990` (`mulchBeforeTill` -> `establishmentBonus`) | source-verified | Whole-field planting only; no zone equivalent |
| Rotation pathogen pressure | `src/farmbench/engine/crop-quality.ts:1612-1625` (host groups), `1685` (`rotationPathogenPressure`), consumed at `crop-quality.ts:672` | source-verified | Field management quality |
| Wheat shares a host group with small grains | `src/farmbench/engine/crop-quality.ts:1619` (`winter_wheat: 'sorghum_small_grain'`) | source-verified | Confirmed |
| Rotation interval for wheat is 1 year | `src/farmbench/engine/crop-quality.ts:1653` | source-verified | Confirmed |
| Stubble flag drives residue/residue handling | `winter_wheat.json` flags; `src/farmbench/engine/crop-completion.ts:145` (`RESIDUE_FACTOR_BY_CROP`), `crop-completion-harvest.ts:1516-1521` | source-verified | Whole-field harvest |
| Winter frost-kill gate applies to wheat | `src/farmbench/engine/agronomy.ts:834-845` (`frostKillGate`), hardiness `-5 C` at `agronomy.ts:407-413`, hardened slope `src/farmbench/engine/timing-curves.ts:248-263` | source-verified | Field stand only |
| Winterkill/frost exposure visible in `get_field_status` | `observability.ts:673` (`frostDamagePct`), `854-866` (`frostEscapeProjectionFor`, `frostRisk`) | source-verified | Field stand only |
| Frost-heave model | None: no `heave` symbol in `src/` | source-verified | Absent |

## End-to-end trace

1. Public tool: `get_field_status` (`observability.ts:460`), `plant_field` (`src/farmbench/tools/registry/field-work.ts:273`), `set_tillage_system` (`field-work.ts:1667`), `apply_lime` (`field-work.ts:571-620`).
2. Schema/registration/availability: `field_work` and `observe` domains, phase `*` / `M/A/E` as declared.
3. Handler: `createPlantWorkOrder` reads `field.soil`, `field.soilClass`, `field.compaction`, `field.stoneLoad`; `applyFieldOperationCompletion` handles lime/till; `createAgronomySystem` prices water, pH, compaction, rotation, hail per tick.
4. Engine mutation: `applyNutrients`/`applyLime` (`src/farmbench/engine/soil.ts`), residue/compaction settlement (`tillage-policy.ts`), stand quality channels.
5. Scheduler/Night: agronomy runs each phase; erosion and residue settle nightly.
6. Observation: soil block, `trafficable`, `soilTempC`, `waterStressKyStage`, frost damage/projection (`observability.ts:540-680`, `854-910`).
7. Ledger/NAV: lime/N application debits cash; growing-crop NAV reads the stand (`src/farmbench/engine/crop-valuation.ts:47`).
8. Invariants: `assertSoils` on every tick (`src/farmbench/engine/state/invariants.ts:117+`).

## Source-verified specifics

- Winter wheat is grouped with the small grains for water stress (`src/farmbench/engine/yield.ts:222-245`), with hardiness `-5 C` (`agronomy.ts:407-413`).
- The wheat stand is treated as "hardened" for frost kill throughout its life (`agronomy.ts:834-845` passes `winterWheat: cropId === 'winter_wheat'`), so the deep-freeze slope of 12 C applies even at autumn emergence.
- Rotation pressure for wheat comes from the shared `sorghum_small_grain` host group, so a preceding wheat/barley/oat crop raises pressure for the next wheat.
- `MULCH_BONUS_CROPS` is consumed at planting, not harvest (the prompt's implementation note says "consumed at harvest"; that wording is inaccurate - Low).

## Gaps

- Zone stands carry no soil-class, pH, water, nutrient or rotation pricing at advance; a zoned winter wheat crop is grown on raw thermal time (see WW-C01 in `findings-and-fixes.md`).
- No frost-heave mechanic exists, and no explicit "winter survival/winterkill risk" field is published; only the generic frost-damage percentage and frost-risk projection are shown.
- Stone penalty and mulch credit do not reach the zoned path.
