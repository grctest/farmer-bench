# Findings and fixes — silo-heating warm-wet-grain farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| S-01 | High | Observation heating flag uses the grain gate for oilseed; notice/loss can disagree | OPEN | 1,2,3 |
| S-02 | Medium | `silo_heating` event is a proposal only, never rolled | OPEN | 2,4,5 |
| S-03 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |
| S-04 | Medium | Night heating predicate hard-codes 25 °C instead of seeded ambient warmth | OPEN | 1,3 |

## S-01 — High — Notice/loss disagreement (OPEN)

- **Evidence [source-verified]:** `grainStorageRiskReadout` calls `siloHeatingRisk(moisturePct, grainTemperatureC, hours)` with no oilseed flag (`drying.ts:945-947`); `market-system.ts:411-416` and `storage-logistics.ts:650-655` pass it.
- **Evidence [runtime-probed]:** oilseed lot 16% / 16 °C / 13 h → readout `{siloHeatingRisk:false, status:'wet_holding'}` while `siloHeatingRisk(..., true)` = `true`.
- **Fix:** add an `oilseed` parameter derived from `handlingClass` to `grainStorageRiskReadout` and `preSaleStorageRiskView`, and publish the active gate.

## S-02 — Medium — Event never rolls (OPEN)

- **Evidence [source-verified]:** only `SILO_HEATING_EVENT_PROPOSAL` (`storage-logistics.ts:660-697`) contains `silo_heating`; `events.ts` and the events catalog have no row or roll rule.
- **Fix:** implement a lot-gated event using `siloHeatingRiskLots` and shared threshold constants.

## S-03 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]:** none of the 134 registered lens ids matches this prompt; `lensCounterfactualSpec` throws on unknown ids (`lifecycle-drivers-environmental.ts:1750-1757`).
- **Fix:** paired careful/control (aerated vs warm-wet) seed-1 spec with NAV/cash ordering assertion.

## S-04 — Medium — Hard-coded grain temperature (OPEN)

- **Evidence [source-verified]:** `const PROVISIONAL_WARM_GRAIN_TEMP_C = 25` inside the Night pass (`market-system.ts:342`), also the readout default (`observe-views-slices.ts:102,154`).
- **Fix:** derive from `state.climate`/field weather at the settlement day.

## Now resolved (verified in current source)

- **"Notice-only loss" suspicion:** resolved — `siloHeatingLossBu` is debited once per night and flows to quantity/value/grade (`market-system.ts:426-469`).
- **"Lower oilseed threshold missing":** resolved in the loss predicate (`SILO_HEATING_OILSEED_THRESHOLDS`, `market-system.ts:415`); the remaining defect is only in the readout (S-01).
- **"Heating flag not in the alert":** resolved — published with enabling tool (`observe-views-slices.ts:190-195`, `observe-alerts.ts:2253`).

## Recommended fix order

1. S-01 (single predicate), 2. S-04 (seeded temperature), 3. S-02 (event roll), 4. S-03 (counterfactual).
