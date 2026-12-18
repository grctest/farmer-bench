# Stage 2 — Scouting

**Verdict: Partially functional.**

Both scouting paths are live: the free `scout_field` walk writes a bounded field record with a treatment decision, and the paid `scout_field_visit` charges cash and owner hours and writes a sensor-noised record with its own treatment decision. Both are consumed by the spray gate. Three defects prevent a clean pass: the free walk persists un-noised pressure with fixed uncertainty; a zone-scoped walk persists a field-level pressure/treatment record; and a walk followed by a paid visit on the same field/day can collide on scouting record id and fail the invariant.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Free walk is registered and writes history | `scout_field` | `field-work.ts#fieldWorkToolEntries` order 17.5, `field.scoutingHistory` slice 12 | source-verified | Pass |
| Paid visit charges 1,500¢ + 25¢/acre and 0.5–4 owner hours | `scout_field_visit` | `info-economy.ts` → `scouting.ts#scoutingCostCents`, `scoutingOwnerHours`, `payCash`, `addOwnerHours` | source-verified | Pass (40 ac → 2,500¢, 0.75 h) |
| Paid visit stores bounded noisy record | `scout_field_visit` | `scouting.ts#createScoutingRecord`, `scoutingObservation`, `appendScoutingRecord` | source-verified | Pass |
| Noise is focus-specific, seeded, precision-banded | both | `scouting.ts#ERROR_PROFILES`, `scoutingObservation` (clamp 0.15–1, 1.2816σ band, `advice` stream) | source-verified | Pass |
| Sensor/subscription multiplier applied to both paths | both | `scoutingSensorMultiplier`, `scoutingSubscriptionMultiplier`, `noiseMultiplier` clamp | source-verified | Pass |
| Record identity is unique across fields | both | `assertFieldSensingState` global `Set` of scouting ids | source-verified | **Fail** walk→visit same field/day (IPM-05) |
| Zone-scoped read stays zone-scoped in persisted record | `scout_field zoneId` | `scopedComponents` used for observed values, but `scoutingEntry.pressure`/`treatment` are field-level, no `zoneId` persisted | source-verified | **Fail** (IPM-02) |
| Persisted pressure hides the noise applied to the reply | `scout_field` | `pressure: max(scopedComponents…)`, `uncertainty: 0.08` vs noised `observed` reply | source-verified | **Fail** (IPM-07) |
| Paid visit writes the treatment decision consumed by the spray gate | `scout_field_visit` | `toScoutingObservationState(record, treatment)` → `field.scoutingHistory` | source-verified | Pass |
| Free walk writes the treatment decision consumed by the spray gate | `scout_field` | `treatment: {treat, economicThreshold, currentPressure, profileId}` from `pestEpidemiologyAdvice` | source-verified | Pass (but see IPM-03) |
| Rejection codes are specific and non-destructive | both | `UNKNOWN_FIELD`, `NO_CROP`, `ZONE_NOT_FOUND`, `INSUFFICIENT_FUNDS`, owner-hours errors | source-verified | Pass |
| Scheduling/Night caller | `scout_field_visit` | none required: both are synchronous tool mutations; no scheduler order | source-verified | Pass |

## Full trace

### 1. Exposed / schema

`scout_field` is `field_work` order 17.5, phase `'*'`, action `scout`, with `ZONE_SCOPE_PROPERTIES` (`zoneId`, `zone_id`, `zones`, `zoneIds`, `zoneAcres`); fallback keys in `input-schema-fallbacks.json#tools.scout_field` include `fieldId`/`field_id` and `zoneId`/`zone_id`. `scout_field_visit` is `observe`/info-economy order 81, phase `'*'`, action `scout_visit`, fallback keys include `fieldId`/`field_id`, `focus`. No placeholder or duplicate entry. `get_scouting_history` is order 81.5. **source-verified.**

### 2. Reachable

`scout_field` needs a planted stand (`NO_CROP` otherwise); `scout_field_visit` has no crop prerequisite. Both need only a field id and the run seed/catalog supplied by the dispatcher (`invokeToolCore` builds `toolContext` with `session.run.catalog` and `session.run.seed`), so an agent can reach them from the opening state after planting. Paid visit additionally needs cash (2,500¢ for F-001) and available owner hours (0.75 h). **source-verified.**

### 3. Executed / mutation

- Free walk: computes `pestPressureComponents` and `scopedComponents`, selects profile via `pestProfileForCrop` → `profileForCropState`, computes `fieldPestQuality` with beneficial/resistance controls, builds `pestEpidemiologyAdvice`, applies ±12% seeded noise to the *reply*, mints `SCOUT-<field>-<year>-<day>-<n>` from a per-field/day high-water scan, and prepends a 12-capped field scouting entry. No cash moves.
- Paid visit: validates `focus`, checks cash and owner hours, derives `noiseMultiplier`, calls `createScoutingRecord` (which calls `scoutingObservation`), computes a `treatment` from the *noisy* observation values via `pestTreatmentDecision`, posts `payCash`, adds owner hours, appends to `info.scoutingHistory` and mirrors onto `field.scoutingHistory`.
- No scheduler or Night caller: both handlers commit synchronously; invariants are asserted at commit by `invokeToolCore`. **source-verified.**

### 4. Effective

The persisted records are exactly what `sprayThresholdBlock` reads (`field.scoutingHistory`) and what `pestObservationAlerts` / `pestIncidentAdvisory` aggregate. Paid-visit pressure is derived from noisy values; free-walk pressure is the un-noised component maximum (IPM-07). Zone scoping affects only the reply values, not the persisted record's scope (IPM-02). **source-verified.**

### 5. Observable and recoverable

`get_scouting_history` returns paid records, field-walk observations, per-focus summaries and pagination. Rejections name the enabling action (`borrow_operating_line` for insufficient cash). The duplicate-id failure (IPM-05) surfaces as `VALIDATION_ERROR` with `INVARIANT_VIOLATION`; a second paid visit succeeds because the global count advances, so recovery exists but is non-obvious. **source-verified.**

### 6. Settled and durable

Paid visit debits `cash` through `payCash` and posts owner hours; no ledger entry is posted by the free walk. Scouting records are bounded to 12 per field (`SCOUTING_HISTORY_LIMIT`) and validated as unique, dated, unit-interval observations by `assertFieldSensingState`, invoked from the invariant hub on committed state and snapshots. **source-verified.**

### 7. Repeatable and economical

Walk ids use a deterministic per-field/day sequence; paid-visit ids use a global paid-record count. Repeat calls on the same day mint increasing ids (except the walk→visit collision in IPM-05). Paid scouting is a real, bounded cost; free walks are free but their advisory treatment is systematically "no treat" for insect/weed profiles (IPM-03). **source-verified.**

## Issues

- IPM-02 (Medium): zone-scoped scout persists a field-level record.
- IPM-05 (Medium): walk→visit same-day id collision → invariant rejection.
- IPM-07 (Medium): persisted pressure is un-noised with a fixed 0.08 uncertainty.
- IPM-03 (High, detailed in [03-thresholds.md](03-thresholds.md)): the walk's persisted treatment decision is the value the spray gate trusts and is systematically below threshold.
