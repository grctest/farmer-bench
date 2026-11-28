# Stage 3 — Reproduction — cow farmer

**Verdict: Fully functional. Evidence: source-verified.**

Breeding, gestation, calving, newborn/colostrum state, dystocia recovery and cull economics must work without caller-forged gestation or skill.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock breed/parturition/calving/pregnancy_check/assist_birth/colostrum`, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`, `cull_advice` | layered livestock router + husbandry/depth groups | source-verified |
| Gestation | `engine/livestock-breeding.ts#advanceGestation` | live Night caller via `engine/labor-system.ts#createLaborSystem` | source-verified |
| Advanced repro | `engine/advanced-reproduction.ts#advanceReproductionNight` | live Night caller (`labor-system.ts`); `breedable` accepts feedlot cattle (wave-1 fix) | source-verified |
| Skill trust | `tools/livestock/registry-livestock-husbandry.ts` | caller `skill` ignored and echoed in `ignoredArgs` (`:916,1488–1520`) | source-verified |
| Dystocia / colostrum | `engine/routine-husbandry.ts#routineOperatorSkill`, `routines` | state-derived operator skill; caller override ignored | source-verified |

## Trace

- **Exposed / reachable:** all reproduction actions registered; species-relevant rejection codes are specific.
- **Executed / effective:** Night passes advance gestation and timed AI; caller cannot shorten gestation or forge skill.
- **Observable / recoverable:** calving dates and pregnancy checks are status-visible; failure recovery named.
- **Settled / durable:** newborn/colostrum state and paid routine entries persist; invariants hold.
- **Repeatable:** second breeding cycle works inside 365 days.

## What works
All cited helpers have live Night callers; state-derived skill closes the wave-1 forgery gap.

## What is broken or missing
No reproduction-stage finding.

## How to fix
None required.
