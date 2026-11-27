# Stage 2: Scouting — ipm-scout-farmer

## Stage verdict

Not functional for threshold parity (both paths persist advice; they disagree — source-verified)

## Scope

Free `scout_field` versus paid `scout_field_visit focus=pest|weed`: fees, owner hours, noise, record identity, freshness, zone scope and which path writes the spray-gate advice.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `scout_field` (`field-work`, M/A/E) and `scout_field_visit` (`info-economy`, `*`) — registered entries | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`, `focus`, `zoneId`, `quantityL`; `scout_field_visit` charges `scoutingCostCents` and `scoutingOwnerHours` | source-verified |
| Dispatcher validation | Dispatcher phase/cash/hour gates; unknown field or invalid focus returns a typed rejection | source-verified |
| Handler | `field-work.ts#scout_field` → `pestEpidemiologyAdvice` and a `SCOUT-` entry; `info-economy.ts#scout_field_visit` → `createScoutingRecord` and `toScoutingObservationState` | source-verified |
| Engine mutation | Both prepend to `field.scoutingHistory` with `treatment`; the free path derives it from engine economics, the paid path from a flat 0.5 threshold | source-verified |
| Scheduler / Night caller | Night pest pass advances pressure; scouting entries persist on the field across ticks | source-verified |
| Persisted state / invariants | History bounded to 12 per field; ids include field/year/day and dedupe by sequence on the paid path | source-verified |
| Observation / alert | `get_scouting_history` and `buildObservation` expose precision/noise and enabling tools | source-verified |
| Ledger / NAV / scoring | Paid visit posts cash once; free scout posts no fee; neither directly changes NAV until a treatment settles | source-verified |

## Positive path

Paid scouting charges cash/owner hours, reduces noise with sensors/subscriptions and writes a treatment decision the spray gate reads.

## Negative / guard path

Insufficient cash or owner hours rejects the paid visit without a record; the free path writes engine-derived advice; the two decisions can differ for the same field (H-40-1).

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#scout_field
- src/farmbench/tools/registry/info-economy.ts#scout_field_visit
- src/farmbench/tools/registry/info-records.ts#SCOUTING_ECONOMIC_THRESHOLD#toScoutingObservationState#appendFieldScoutingObservation
- src/farmbench/engine/scouting.ts#createScoutingRecord#scoutingCostCents

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **H-40-1 (High)** — Paid and free scouting produce differing treatment advice consumed by the same spray gate.
