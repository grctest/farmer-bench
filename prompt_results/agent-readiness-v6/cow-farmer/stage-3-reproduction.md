# Reproduction — cow farmer

**Verdict: Fully functional for technical reproduction — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock` breed/parturition/calving/pregnancy_check/assist_birth/colostrum, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo` | layered registries | source-verified |
| Night | `advanceGestation`, `advanceReproductionNight` (`labor-system.ts`) | owner-only callers | source-verified |
| State | newborn/colostrum/dystocia state persisted | live | source-verified |
| Forgery | caller cannot forge gestation/skill | engine-owned | source-verified |
| Economics | no cattle-only margin | COW-01 | committed-artifact |

## Trace

Breeding windows, gestation, Night resolution and recovery are engine-owned and live. No persona profitability claim (COW-01).

## How to fix

Add cattle-only seed drivers.
