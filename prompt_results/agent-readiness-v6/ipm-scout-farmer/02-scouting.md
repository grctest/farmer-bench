# Stage 2 — Scouting

Tools: `scout_field` (field-work.ts:643, order 17.5, phase `*`) and paid `scout_field_visit focus=pest|weed|…` (info-economy.ts:581, order 81, phase `*`, domain observe).

| Element | scout_field (free) | scout_field_visit (paid) |
|---|---|---|
| Schema/handler | Validates field/zone (ZONE_NOT_FOUND :666), NO_CROP if no stand (:670-676); computes components via pestPressureComponents (:687), epidemiology via pestEpidemiologyAdvice (:750) | Validates focus enum (:597-612), cash `scoutingCostCents(acres)=1500+ceil(25*acres)` and owner hours (scouting.ts:34-50), INSUFFICIENT_FUNDS/owner-hours codes (:617-630) |
| Mutation | Prepends field.scoutingHistory slice 12, id `SCOUT-<field>-<year>-<day>` (:822-860); **no cash/hours charge in handler** | createScoutingRecord+appendScoutingRecord (info store) AND appendFieldScoutingObservation (field store) via toScoutingObservationState (info-records.ts:73-91); payCash + addOwnerHours (:658-677) |
| Noise/precision | noiseFor ±12% × sensor/subscription multiplier clamped 0.15-1 (:764-796); uncertainty hardcoded 0.08 (:835) | scoutingObservation (scouting.ts:182-241): per-focus absolute SD, 80% band 1.2816σ, precision=max(0.05,1-0.55*mult) |
| Treatment advice consumed by spray gate | Yes: treatment={treat,economicThreshold,currentPressure,profileId} from epidemiology (:837-845) | Yes but different: treat = pressure >= 0.5 fixed (SCOUTING_ECONOMIC_THRESHOLD, info-records.ts:70,85); pest pressure = max(insects,disease) excluding weeds (:56-57) |
| Night/scheduler caller | None needed (synchronous) | None (synchronous) |
| Persisted/invariants | slice(0,12) both paths | slice 12 both stores |
| Ledger | none | payCash posts scouting visit |
| file:symbol | field-work.ts scout_field; scouting.ts#createScoutingRecord/:244, #appendScoutingRecord/:269 | info-economy.ts scout_field_visit; info-records.ts#toScoutingObservationState |
| Evidence | source-verified | source-verified |
| **Verdict** | **Fail (Effective gate)** — see H-40-2: paid path can block a spray the free/profile path approves and vice-versa; latest-record-wins in sprayThresholdBlock regardless of focus/path | |

Trace: registry → validateToolArgs (fallback JSON keys) → handler → (paid: ledger+info+field stores; free: field store) → spray gate reads field.scoutingHistory[0] (field-work-resistance.ts:121-176). Duplicate-ID risk on free path: same field/day/id repeats with no dedup check (M-40-1).
