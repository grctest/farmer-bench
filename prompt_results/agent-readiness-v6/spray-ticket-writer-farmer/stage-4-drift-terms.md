# Stage 4 — Drift terms — spray-ticket writer

## Stage verdict

Partially functional.

## Scope

Trace `get_spray_stop_status` and completed-order settlement through field weather, wind-scaled setback, downwind deposition, ticket buffer, read-back and neighbour complaints.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_spray_stop_status` `observability.ts:1327`; `spray_field` ticket keys | Exposed | source-verified |
| Provider schema / fallback / aliases | `bufferM`, `readBack`, `stopRule` alias keys | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `observability.ts:1357`; `crop-operations.ts:780` | Real handler | source-verified |
| Engine mutation | `applySprayDriftComplaints` `crop-interventions.ts:216`; `driftDepositionFactor` `weather.ts:1219` | Mutates standing | source-verified |
| Scheduler / Night caller | Night community complaint pass | Runs | source-verified |
| Persisted state / invariants | neighbour standing, complaints | Guarded | source-verified |
| Observation | drift exposure in `observe.ts` optional field | Partial | source-verified |
| Ledger / NAV / scoring | complaint affects standing; no direct ticket-buffer settlement | Partial | source-verified |

## Positive path

`driftSetbackDistanceM`/`driftDepositionFactor` compute wind-scaled setback and downwind deposition (`crop-operations.ts:587-603`); `applySprayDriftComplaints` routes a realized complaint to `recordNeighbourComplaint` (`crop-interventions.ts:293`) and standing. Complete tickets lower complaint odds via the live multiplier.

## Negative / guard path

Both geometry callers use the label buffer, not the ticket: `crop-operations.ts:588` passes `baseBufferM: label?.bufferM ?? 0` and `crop-interventions.ts:240` uses `CROP_PROTECTION_LABELS[productId]?.bufferM ?? 0`. A wider ticket `bufferM` therefore changes completeness/odds but not the physical setback or deposition target. `readBack` identity/day is parsed but does not gate geometry.

## Exact citations

- `src/farmbench/engine/crop-operations.ts` (`:587`, `:588`, `:603`)
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (`:216`)
- `src/farmbench/engine/weather.ts#driftDepositionFactor` (`:1219`)
- `src/farmbench/tools/registry/observability.ts` (`:1357`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-03 | Medium | Ticket `bufferM` does not widen drift setback/deposition; label buffer used at both sites. |
