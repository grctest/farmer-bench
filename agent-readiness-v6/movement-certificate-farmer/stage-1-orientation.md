# Stage 1 — Orientation

## Stage verdict

Partially functional. `get_observation`, `get_herd_status`, `get_livestock_movements`, `manage_livestock action=standstill_status` and `get_chain_audit` disclose premises ids, movement pages/cursors, certificates and standstill clocks; runtime confirmation was not performed (source-verified; runtime not re-probed).

## Scope

Verify premises IDs, movement history, certificates, paging cursors and active standstill clocks are visible before a move or sale.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_observation` (`observe.ts:259`), `get_herd_status` (`foundation.ts#foundationToolEntries`), `get_livestock_movements` (`foundation.ts:106-112`), `get_chain_audit` (`foundation.ts:131`), `standstill_status` via `src/farmbench/tools/livestock/registry-livestock-followups.ts:1047`; phases `*` or `M/A/E`, read-only. | source-verified |
| Provider schema / fallback / aliases | `get_livestock_movements` admits `cursor`/`limit`/`herdId`; `manage_livestock` admits `action`/`herdId`; aliases mirror snake_case ids. | source-verified |
| Dispatcher validation | `validateToolArgs`; read paths do not mutate state. | source-verified |
| Handler | `foundation.ts:725-760` pages movements via `movementPage(herd, cursor, limit)` and returns `chainAuditReport`; `standstillFollowup` reports `standstillStatus`. | source-verified |
| Engine mutation | None for reads. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` advances disease/reportable clocks Nightly. | source-verified |
| Persisted state / invariants | `herd.movements` cap 256, `herd.premisesId`, `herd.disease`; `assertStateInvariants` and `assertLivestock`. | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` plus `observe-views.ts` publishes movement/certificate/standstill state. | source-verified |
| Ledger / NAV / scoring | Read-only; compliance effects post through sale gates and verification credit. | source-verified |

## Positive path

An agent paginates a herd's movement ledger, reads its certificates and `standstillStatus`, and checks `get_chain_audit` before issuing a new movement.

## Negative / guard path

Unknown herd yields empty pages/status; a cursor beyond the ledger returns an empty page with `nextCursor: null`.

## Citations

`src/farmbench/tools/registry/foundation.ts:185-509,725-760`; `src/farmbench/engine/livestock-movements.ts#movementPage` (:237-256); `src/farmbench/engine/livestock-reportable.ts#standstillStatus`.

## Stage findings

- **MV-04 — Low:** `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (:65) has no live caller; the authoritative cap is `HERD_MOVEMENT_CAP` in `livestock-movements.ts`.
