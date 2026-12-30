# 2. Scouting

**Stage verdict: partially functional (source-verified).** Both the free walk (`scout_field`) and the paid visit (`scout_field_visit`) are live, charge correctly, respect bounded history, and write the persisted `treatment` block the spray gate reads. However the two paths allocate *the same record id* on the same field/day (IPM-03), the zone-scoped walk writes a field-level record (IPM-02), and the paid visit's treatment advice is derived from instantaneous pressure only, making it dominated by the free walk (IPM-08).

## Scope

`scout_field` vs `scout_field_visit focus=pest|weed`; fees, owner hours, noise, record identity, freshness, zone scope, and which path writes the treatment advice consumed by the spray gate.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `scout_field` (`registry/field-work.ts:708`, order 17.5, phase `*`) and `scout_field_visit` (`registry/info-economy.ts:709`, order 81, phase `*`). Each one registry entry; schemas generated from `fallbackArgKeysFor` (closed) so `fieldId`/`field_id`, `zoneId`/`zone_id`, `focus` all admit. | source-verified |
| Reachable | `scout_field` requires an existing field and a crop stand (`NO_CROP` otherwise); `scout_field_visit` requires cash ≥ `scoutingCostCents(acres)` and owner hours available via `ownerHoursError`. Opening 40-ac field: 2,500¢ and 0.75 owner-hours per visit. | source-verified |
| Executed | Dispatcher validates/normalizes; `scout_field` mutates `field.scoutingHistory` (walk entry + optional zone `lastScouted*`/pestLevel); `scout_field_visit` debits cash via `payCash`, adds owner hours, appends the `ScoutingRecord` to `info.scoutingHistory` and a `ScoutingObservationState` to `field.scoutingHistory`. | source-verified |
| Effective | Both paths write `treatment: {treat, economicThreshold, currentPressure, profileId}` onto the field record; `sprayThresholdBlock` (`field-work-resistance.ts:118`) consumes the newest matching `entry.treatment.treat`. | source-verified |
| Observable | Outputs: walk returns tiers/expected loss, epidemiology, resistance, weed ladder, advice string; visit returns the noisy record, sensor/subscription multiplier, and echoes cost/hours inside the record. | source-verified |
| Settled | Paid visit posts cash immediately (`payCash`), walk costs nothing. History capped at 12 on both stores (`SCOUTING_HISTORY_LIMIT`). Duplicate-id risk (IPM-03) is not checked by `assertStateInvariants`. | source-verified |

## Trace

- **Public tool / action.** `scout_field` action `scout`, phase `*`; `scout_field_visit` action `scout_visit`, phase `*`.
- **Handler.** `field-work.ts` inline invoke (lines ~700–1060) → `pestPressureComponents`, `pestProfileForCrop`, `fieldPestQuality`, `pestEpidemiologyAdvice`, `scoutingSensorMultiplier`, `scoutingSubscriptionMultiplier`. `info-economy.ts` inline invoke (lines ~709–865) → `readInfo`, `scoutingCostCents`, `scoutingOwnerHours`, `createScoutingRecord`, `appendScoutingRecord`, `toScoutingObservationState`, `appendFieldScoutingObservation`.
- **Engine mutation.**
  - Walk: prepends `{id, yearIndex, day, focus, pressure, uncertainty, source:'walk', treatment}` to `field.scoutingHistory` (slice 12); with `zoneId`, also stamps that zone's `lastScoutedYearIndex`, `lastScoutedDay`, `pestLevel`, `diseaseLevel`.
  - Visit: `payCash(costCents)`; `addOwnerHours(ownerHours)`; `appendScoutingRecord(info.scoutingHistory, record)` (slice 12 per field); `appendFieldScoutingObservation(field, observation)` (slice 12).
- **Fees / hours / noise.** `SCOUTING_BASE_FEE_CENTS = 1500`, `SCOUTING_CENTS_PER_ACRE = 25` → `1,500 + ceil(acres×25)`; owner hours `clamp(0.5 + acres/160, 0.5, 4)`. Visit noise via `ERROR_PROFILES` absolute/relative SDs scaled by `noiseMultiplier`, `precision = max(0.05, 1 − 0.55×multiplier)`. Walk noise is a 0.12-scaled uniform (× sensor/subscription multiplier) with `precision` published in `observationPrecision`.
- **Which path feeds the gate.** Both persist `treatment` (the exact field `sprayThresholdBlock` reads). A visit record's `treatment` uses only instantaneous observed pressure (`pestTreatmentDecision` on visit values), whereas the walk's `treatment` comes from `pestEpidemiologyAdvice` (degree-day + persisted infection). Records with no `treatment` (e.g. worker transect in `registry/labor.ts`) fall back to `scoutingPressureBlock` (action threshold).
- **Freshness.** `SPRAY_SCOUT_FRESHNESS_DAYS = 45` in `field-work-resistance.ts`; stale/missing reads return `ENABLING_TOOL_REQUIRED` tagged `SCOUT_REQUIRED` with `enablingTool: 'scout_field'`.
- **Record identity.** `scout_field` id = `SCOUT-<field>-<year>-<day>-<per-field-max+1>`; `scout_field_visit` id = `SCOUT-<field>-<year>-<day>-<total-info-records+1>`; worker transect id = `SCOUT-<field>-<year>-<day>-<taskId>`. `engine/scouting.ts#nextFieldScoutingId` exists to unify these but has **zero callers**. On a fresh farm, a walk then a visit on the same field/day both produce `SCOUT-F-001-<year>-<day>-1` (IPM-03).
- **Persistence / invariants.** `field.scoutingHistory` is not part of `assertUniqueIds`; duplicate ids pass invariants silently.
- **Observation / alerts.** `get_scouting_history`; `get_field_status.lastScouting` (latest by ordinal) and `resistanceRisk`; `pestObservationAlerts` and `pestPressure` on `get_observation`.
- **Ledger / NAV.** Visit → `payCash` (cash debit, no revenue); walk → no posting.
- **Exact symbols.** `field-work.ts#fieldWorkToolEntries`, `info-economy.ts#infoEconomyToolEntries`, `scouting.ts#createScoutingRecord`, `scouting.ts#appendScoutingRecord`, `scouting.ts#nextFieldScoutingId`, `field-work-resistance.ts#sprayThresholdBlock`, `field-work-advisory.ts#pestEpidemiologyAdvice`.

## Findings touched

- IPM-02, IPM-03, IPM-08, IPM-09 (see `findings-and-fixes.md`).
