# Stage 6 — Ledger bounds

## Stage verdict

Partially functional. The genetics ledger is capped, paged, stable-id and writes offspring records at birth; no runtime replay of a large-herd ledger was executed (source-verified; runtime not re-probed).

## Scope

Verify `get_genetics cursor=... limit=...`: genetics record cap, archival order, stable animal/parent ids, offspring creation at birth, duplicate-record prevention and continued recording on large herds.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_genetics` in `advancedSystemsToolEntries`; `manageLivestockDepth` paging. | source-verified |
| Provider schema / fallback / aliases | `cursor`, `limit` (clamped 1..200). | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `getGeneticsStatus` in `registry-livestock-depth.ts:690-720`. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP`, `#appendGeneticsRecord` (:864), `#ensureIndividuals` (:224), `#writeHerdCalvingGenetics` (:1175). | source-verified |
| Scheduler / Night caller | Calving writes via `livestock-detail-tick.ts:298` and husbandry parturition. | source-verified |
| Persisted state / invariants | `state.genetics` records/cap; `assertStateInvariants`. | source-verified |
| Observation | Paged `ledger` with `ledgerCursor`/`ledgerTotal`. | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` has no genetics bucket (BG-14). | source-verified |

## Positive path

The agent pages through a capped genetics ledger with stable ids; each birth appends one offspring record and the cap preserves the most recent records.

## Negative / guard path

Duplicate ids are skipped; `limit` is clamped. No duplication defect confirmed.

## Citations

`src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP`, `#appendGeneticsRecord` (:864), `#ensureIndividuals` (:224), `#writeHerdCalvingGenetics` (:1175); `src/farmbench/tools/livestock/registry-livestock-depth.ts:690-720`.

## Stage findings

No stage-specific defect confirmed (source-verified).
