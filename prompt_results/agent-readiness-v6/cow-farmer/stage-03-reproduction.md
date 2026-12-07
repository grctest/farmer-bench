# Stage 3: Reproduction

Breeding, calving/parturition, pregnancy checks, colostrum, synchronisation and embryo transfer with Night resolution.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `manage_livestock breed|parturition|calving|pregnancy_check|assist_birth|colostrum`, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`, `cull_advice`. |
| Reachable | Verified (doc) | Breedable cattle only; feedlot excluded (`engine/advanced-reproduction.ts#breedable`, `engine/livestock-breeding.ts#FEEDLOT_NOT_BREEDABLE`). |
| Executed | Verified (symbol) | `engine/livestock-breeding.ts#advanceHerdGestation` is the Night birth authority; `engine/advanced-reproduction.ts#advanceReproductionNight` resolves timed AI. |
| Effective | Partial | `gestationLossProbability` (0.01 base, +0.06 thin/overconditioned, capped 0.25) and `thiConceptionPenalty` are live risk inputs. |
| Observable | Verified (doc) | Calving-due alerts (`calving:<id>:due` at ≤14 days, `observe-alerts.ts:1738-1749`). |
| Settled | Partial | Vet/protocol fees post veterinary/cash; not re-probed. |
| Repeatable | Verified (doc) | Breeding windows and gestation table (`engine/livestock-breeding.ts#BREEDING_WINDOWS`). |

## Trace

- Public tool/action: reproduction actions above.
- Registration/availability: `manage_livestock`, advanced-reproduction tools.
- Handler: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `engine/advanced-reproduction.ts#scheduleSyncProtocol`.
- Engine mutation: breeding state, gestation, newborn, colostrum.
- Scheduler/Night caller: `advanceHerdGestation`, `advanceReproductionNight`, `createLaborSystem`.
- Persisted state/invariants: breeding records, parturition rows, genetics ledger.
- Observation/alert: calving due, pending AI.
- Ledger/NAV: veterinary/cash postings.
- Source symbol: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`.
- Evidence class: source-verified symbol existence + committed-artifact.

## Verdict

Partially functional. The reproduction authorities and risk inputs exist and are Night-driven; no full calving→colostrum→weaning run was executed here.
