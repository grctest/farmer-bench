# Stage 1 — Orientation

## Stage verdict

Partially functional. Genetics/herd/reproduction status tools are registered and expose EPDs, pedigree depth, selection goals, inbreeding, breeding state, protocols and paging with live observation; no runtime replay of paging was executed (source-verified; runtime not re-probed).

## Scope

Verify `get_genetics`, `get_herd_status` and `get_advanced_reproduction_status`: EPDs, pedigree depth, selection goals, inbreeding, replacement pressure, breeding state, protocol/transfer records and paging.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_genetics` in `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `get_herd_status` in `foundationToolEntries`; `get_advanced_reproduction_status` in `advancedReproductionToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `cursor`, `limit`, `herdId`, `goal` keys in fallback schemas. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `getGeneticsStatus`, `manageLivestockDepth` in `src/farmbench/tools/livestock/registry-livestock-depth.ts`. | source-verified |
| Engine mutation | Read-only; `src/farmbench/engine/livestock-genetics.ts#pedigreeInbreedingPct` (:366), `#selectionIndex`, `#selectMatings`. | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | `state.genetics` records, cap; `assertStateInvariants`, `assertAdvancedSystemsStateInvariants`. | source-verified |
| Observation | Genetics block in `src/farmbench/engine/observe-alerts.ts:1342-1374`. | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` has no genetics bucket. | source-verified |

## Positive path

The agent reads genetics with `cursor`/`limit` to page the ledger and sees EPDs, inbreeding and replacement pressure.

## Negative / guard path

Out-of-range `limit` is clamped; unknown herd returns a specific code. No defect confirmed.

## Citations

`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus`; `src/farmbench/engine/livestock-genetics.ts#pedigreeInbreedingPct` (:366); `src/farmbench/engine/observe-alerts.ts:1342-1374`.

## Stage findings

Earlier observation gap (BG-10) is closed in current source (source-verified).
