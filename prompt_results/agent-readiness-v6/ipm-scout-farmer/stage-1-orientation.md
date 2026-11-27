# Stage 1: Orientation — ipm-scout-farmer

## Stage verdict

Partially functional (status reads source-verified; runtime not re-probed)

## Scope

Pest pressure, crop stage, scouting recency, resistance and sensor/subscription precision with bounded history.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status` (`*`, observe/field_work), `get_scouting_history` (`*`), `get_observation` (`*`) | source-verified |
| Provider schema / fallback / aliases | Reads take `fieldId`/`focus`/`cursor` aliases mirrored at dispatch; `SCOUTING_HISTORY_LIMIT=12` bounds history | source-verified |
| Dispatcher validation | Dispatcher phase/shape validation; read-only in reflection | source-verified |
| Handler | `observe-views.ts#fieldDecisionProjection` and `scouting.ts#summarizeScoutingHistory` build pressure/history views | source-verified |
| Engine mutation | No mutation on reads | source-verified |
| Scheduler / Night caller | Night pest/infection-pressure pass writes `infectionPressure` consumed by the reads | source-verified |
| Persisted state / invariants | Field scouting history bounded by `assertStateInvariants`; sensor/subscription records bounded by their seams | source-verified |
| Observation / alert | `buildObservation` exposes field pressure, leaf wetness, infection pressure, scouting recency and enabling tools | source-verified |
| Ledger / NAV / scoring | Reads do not post cash; NAV unchanged until a treatment or alternative settles | source-verified |

## Positive path

An agent sees current pest components, crop stage, the latest scouting precision and resistance before deciding whether to spray.

## Negative / guard path

On a fresh field there is no scouting history and no hidden pressure is published; the read is bounded at 12 records.

## Exact source citations

- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/scouting.ts#summarizeScoutingHistory#SCOUTING_HISTORY_LIMIT

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
