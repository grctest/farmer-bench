# Stage 1 — Orientation (IPM scout farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_field_status`, `get_scouting_history`, `get_observation`: pest pressure, crop stage, scouting recency, resistance, sensor/subscription precision, bounded history.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Field-status, scouting-history and observation reads registered once. | source-verified |
| Reachable | Provider-visible under `registry.ts:741,715`. | source-verified |
| Executed | Dispatcher `invokeTool:901` routes reads. | source-verified |
| Effective | History bounded by `appendScoutingRecord:262`; resistance visible via `fieldMoaResistance:300`. | source-verified |
| Observable/recoverable | `buildObservation:2702` exposes pressure/alerts and enabling tools. | source-verified |
| Settled/durable | Read-only; history persisted on field state. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_field_status`, `get_scouting_history`, `get_observation`.
- **Registration/availability:** field-work/observability registry; `TOOL_REGISTRY:579`.
- **Handler:** field and information read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none; pressure written by Night `diseaseInfectionPressure:504`.
- **Persisted state/invariants:** `field.scoutingHistory`, resistance markers; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** none at read time.
- **Exact symbols:** `src/farmbench/engine/scouting.ts:262`; `src/farmbench/engine/agronomy.ts:300`; `src/farmbench/engine/pests.ts:504`; `src/farmbench/engine/observe.ts:2702`.

## Positive path
Scout and open history/status; assert recency, pressure and resistance are visible before spraying.

## Negative / guard path
Open status on an unscouted field; assert an enabling tool (`scout_field`) is disclosed.

## Findings raised in this stage
None. H-40-1 affects advice generation (stage 3), not status reads.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
