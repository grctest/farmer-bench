# Stage 2: Scouting — IPM scout farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Free `scout_field` versus paid `scout_field_visit focus=pest|weed`; fees, owner hours, noise, record identity, freshness, zone scope and which advice the spray gate consumes.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `scout_field` (`tools/registry/field-work.ts:356`, phase `'*'`); `scout_field_visit` (`tools/registry/info-economy.ts:535`) | source-verified |
| Provider schema / fallback | `fieldId`, `zoneId`, `focus`, `sensorId`, `subscriptionId` registered | source-verified |
| Dispatcher validation | Unknown field → `UNKNOWN_FIELD`; unknown zone → `ZONE_NOT_FOUND`; bare ground → `NO_CROP` | source-verified |
| Handler | Free path builds `pestPressureComponents`, `fieldPestQuality`, `pestEpidemiologyAdvice`; paid path calls `createScoutingRecord` | source-verified |
| Engine mutation | Both paths append `field.scoutingHistory`; paid path pays `SCOUTING_BASE_FEE_CENTS=1_500` + per-acre and adds owner hours | source-verified |
| Scheduler / Night caller | Night infection pass writes `infectionPressure` read by advice | source-verified |
| Persisted state / invariants | Record id `SCOUT-<field>-<year>-<day>-<n>`; history bounded at 12 | source-verified |
| Observation / alert | `get_scouting_history` exposes noise/precision basis | source-verified |
| Ledger / NAV / scoring | Paid visit posts cash/owner hours; free read posts nothing | source-verified |

## Positive path

A paid pest visit records a noisy observation with sensor/subscription precision, and the spray gate reads the persisted treatment advice.

## Negative / guard path

A stale scout (`SPRAY_SCOUT_FRESHNESS_DAYS`) or a `treatment.treat=false` record produces `ENABLING_TOOL_REQUIRED` / `BELOW_ACTION_THRESHOLD` at booking, forcing a re-scout.

## Exact source citations

- `src/farmbench/tools/registry/field-work.ts#scout_field` (356-560)
- `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (535-640)
- `src/farmbench/engine/scouting.ts#createScoutingRecord`, `#appendScoutingRecord`
- `src/farmbench/tools/registry/info-records.ts#appendFieldScoutingObservation`
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; both writer paths reach the gate's read seam.
