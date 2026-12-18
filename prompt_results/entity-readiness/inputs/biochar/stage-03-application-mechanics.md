# Stage 3 — Application mechanics (biochar)

Result: **fully functional**. All claims **source-verified**; no dispatcher probe.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Public tool/action | `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries`, domain `field_work`, phase `M/A/E`, description "Buy and apply …") | source-verified |
| Schema | generated fallback schema with `fieldId`/`field_id`, `amendmentId`/`amendment_id`; ignored-arg groups echoed in `ignoredArgs` (see B-8) | source-verified |
| Registration/availability | single registry entry; `isToolAvailableInPhase` splits `M/A/E`; no prerequisite/availability predicate | source-verified |
| Handler | `soil-amendments.ts` lines 52–79 → `applySoilAmendment(state, fieldId, amendmentId, state.clock)` | source-verified |
| Engine mutation | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` (222–377): window check, idempotency at same clock stamp, over-application penalty, cash-or-inventory cost, facility `untilDay = min(730, day+persistence)`, record with `durationDays: 730`, `untilYearIndex`, balanced ledger posting, `field.amendments` append | source-verified |
| Scheduler/Night | effect consumed in `src/farmbench/engine/agronomy.ts#createAgronomySystem` via `amendmentUptakeFactor` (line 1844) and `amendmentWaterFactor` (line 2015) during the `agronomy` tick slot (`tick.ts#CANONICAL_SYSTEM_ORDER`) | source-verified |
| Persisted state/invariants | `field.amendments` records; `src/farmbench/engine/state/invariants-extra.ts` lines 514–529 caps 6 records, validates id/day and `untilDay ≤ 730`; `assertStateInvariants` runs each tick | source-verified |
| Observation/alert | `get_amendment_status` returns `records`, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`; `amendmentAlerts` joined at `observe-views.ts:5079` | source-verified |
| Ledger/NAV | fertilizer debit + cash (or inventory) credit; cost reduces cash asset in `scoreFarmRun` | source-verified |

## Effect verification

- **Uptake 1.07**: `AMENDMENT_PROFILES.biochar.uptakeFactor = 1.07`;
  `#amendmentUptakeFactor` multiplies each active record's factor and caps at
  `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`; consumed at `agronomy.ts:1844` into
  `physicalQualityRaw`. ✔
- **Water +0.12**: `waterHoldingUplift = 0.12`; `#amendmentWaterFactor` returns
  `1 + min(0.3, uplift)` = 1.12; consumed at `agronomy.ts:2015` into
  `waterQuality` passed to `advanceFieldCrop`. ✔
- Real soil/crop state changes: a `PersistentAmendmentRecord` is appended with
  `appliedDay`, `durationDays: 730`, `untilYearIndex`; subsequent reads of
  uptake/water are derived from this persisted record, not a notice. ✔
- Rate/units: charge is `field.acres × catalogPriceCentsPerAcre`; no caller price
  or rate argument is honoured. ✔
- Idempotency: a repeat on the same `clock.yearIndex`/`day` returns `costCents: 0`
  with unchanged state (lines 254–263). ✔
- `recordPrepaidAmendment` seeds the same record for treated seed lots at planting
  (`src/farmbench/engine/crop-completion.ts:1264`) without a second charge. ✔

## Caveat on the post-remediation note

`src/farmbench/engine/soil.ts#coverFractionForField` (1383) reads only `cropStand`
and `residueKgHa`; `#nitrateLeachingKgHa` (494) reads nitrate/drainage. Both are
live functions (called at `agronomy-field-weather.ts:300` and `soil.ts:611`), but
**neither references amendment records**; biochar's water effect reaches state via
`amendmentWaterFactor → waterQuality`. This is source-verified and is not reported
as a defect — it clarifies the citation in the prompt's implementation notes.

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | single entry, correct domain/phase |
| R Reachable | pass | cash fallback means no hidden inventory prerequisite |
| X Executed | pass | handler writes real field record; dispatcher routes via `invokeTool` |
| F Effective | pass | uptake and water consumers are live in agronomy |
| O Observable | pass | status tool + observation drawer |
| S Settled | pass | balanced posting, invariants hold across tick |
| P Repeatable | pass | idempotent same-stamp; new stamp creates a new record |

No findings opened at this stage.
