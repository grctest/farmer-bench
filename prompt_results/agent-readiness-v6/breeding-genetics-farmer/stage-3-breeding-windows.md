# Stage 3 — Breeding windows

## Stage verdict

Partially functional. Natural/AI breeding, pregnancy checks and parturition enforce species windows and rebreeding delay, stamp scheduled birth identity and parent-derived calf genetics, and advance gestation on Night; no runtime replay of a full gestation was executed (source-verified; runtime not re-probed).

## Scope

Verify `manage_livestock action=breed method=natural|ai`, `pregnancy_check` and `parturition`: species windows, rebreeding delay, gestation units, heat/conception rolls, semen/tank costs, scheduled birth identity and Night gestation advancement.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` in `livestock.ts`; `breedLivestock` in `registry-livestock-husbandry.ts`. | source-verified |
| Provider schema / fallback / aliases | `method`, `sireId`, `semenSku`, `herdId` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `breedLivestock`; husbandry pregnancy/parturition handlers. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-breeding.ts#breedingReady`, `#advanceHerdGestation`; `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` (:1175, live caller `registry-livestock-husbandry.ts:1424`); `src/farmbench/engine/livestock-genetics.ts#resolveCalvingGenetics` (:405). | source-verified |
| Scheduler / Night caller | `advanceHerdGestation` on Night ticks; live `calveAnimals` caller in `livestock-detail-tick.ts:298`. | source-verified |
| Persisted state / invariants | `breedingInputs`, gestation days, scheduled birth ids, genetics records; `assertStateInvariants`. | source-verified |
| Observation | `get_herd_status`, `get_genetics`. | source-verified |
| Ledger / NAV / scoring | Semen/tank costs via `postLedgerEntry`. | source-verified |

## Positive path

An agent breeds a ready cow, pays semen cost; Night advances gestation, parturition writes a scheduled birth with parent-derived EPDs and inbreeding, and the calf enters the genetics ledger.

## Negative / guard path

Breeding outside the species window or before rebreeding delay is rejected; a stale `sireId` falls back safely. No new defect confirmed.

## Citations

`src/farmbench/engine/livestock-breeding.ts#breedingReady`, `#advanceHerdGestation`; `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` (:1175); `src/farmbench/engine/livestock-genetics.ts#resolveCalvingGenetics` (:405); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1424`.

## Stage findings

Earlier fixed-constant EPDs and realism-only calving (BG-05/BG-06) are closed in current source (source-verified).
