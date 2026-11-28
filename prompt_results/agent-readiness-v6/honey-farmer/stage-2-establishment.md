# Stage 2 — Establishment — honey farmer

**Verdict: Fully functional. Evidence: source-verified.**

`manage_bees establish` acquires colonies, `place` configures siting, `plan_move` briefs distance/night timing/forage/contract terms — with helpers kept distinct from public tools.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `manage_bees establish/place/plan_move` | exactly one `manage_bees` registration (`tools/livestock/apiary.ts:41`); `beesToolEntries` only adds the treatment guard | source-verified |
| Engine | `engine/bees.ts#createApiarySystem`, `#updateColony` | live tick/tool callers | source-verified |
| Helpers | `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField` | `engine/apiary-quality.ts` | helper-only, not public tools | source-verified |
| Calibration | `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`, `#CALIBRATED_APIARY` | bloom/grade/winter/treatment economics | source-verified |
| Capacity | `registry-livestock-bees.ts:173` `maxColonies` | catalog ceiling enforced and published | source-verified (HNY-04 resolved) |

## Trace

- **Exposed / reachable:** one registration; establishment requires cash and catalog colony rules.
- **Executed / effective:** colonies and siting persist; helpers feed real settle/read paths.
- **Observable / recoverable:** stand-plan rejection names `planHiveMove`; capacity ceiling visible.
- **Settled / durable:** colony ids unique; invariant `assertApiaryContracts` holds.
- **Repeatable:** second establishment respects ceiling.

## What works
Single registration, calibrated siting/bloom economics, stand-plan recovery, published capacity.

## What is broken or missing
No establishment-stage finding.

## How to fix
None required.
