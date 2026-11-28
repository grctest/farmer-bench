# Findings and fixes — ambient-humidity aeration farmer (re-run)

Severity-ranked, source-first. All claims re-verified against current source or a fresh runtime probe. Evidence: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## Medium — engine helper still accepts caller-supplied air [source-verified]

`drying.ts#aerateGrainLot:1228-1280` takes `airTemperatureC` and `relativeHumidityPct` directly from input. Only the registry layer (`tools/registry/storage.ts#aerateStorage:983-995` → `storage-logistics.ts#storageAirForDay:213-243`, which does `void overrides` at :234) enforces weather truth and echoes `ignoredArgs`.
**Fix:** add a weather-attestation/source field to `AerateGrainInput` and reject `source:'caller'` in `aerateGrainLot`, keeping pure tests explicitly attested.

## Medium — no full-season aeration profitability evidence [source-verified] [committed-artifact]

`runner/lifecycle-drivers-environmental.ts:1026-1032` prices a lot-value/grade delta as a state-transform proxy; the shipped `scripted_farm_year` driver never aerates, and `docs/reference/scripted-year-baseline.json` shows all three seeds unprofitable.
**Fix:** add a driver that aerates wet lots using `storageAirForDay` and compares NAV/cash to a humid control; publish as separate evidence.

## Low — free drying when no persisted dryer exists [source-verified]

`tools/registry/storage.ts` (~756, ~859) sets `fuelCostCents = 0` when `persistedDryer === undefined`, so a farm with no dryer state dries at zero fuel cost and has no effective air temperature for heat damage.
**Fix:** return `NO_DRYER` with an enabling tool, or supply an engine-owned default dryer profile, in `dryBatch`.

## Low — 24 h cap requires multi-call planning [source-verified]

`drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (270) bounds each call; reaching a low equilibrium from very wet grain needs repeated calls and fan cost, with no estimate exposed.
**Fix:** publish `hoursToTarget` in `aerateStorage` data using inverted `aeratedMoisturePct`.

## Non-findings (verified working)

Seeded humidity (`weather.ts#relativeHumidityForDay`, runtime variability), weather-derived equilibrium (`drying.ts#aerationEquilibriumMoisturePct`, `#aeratedMoisturePct`), fan-cost posting and moisture/quantity/grade mutation (`#aerateGrainLot`), fuel/capacity gates and ledger posting (`registry/storage.ts#dryBatch`), heat damage with engine-owned ceiling and `heat_damaged` grade (`drying.ts#heatDamageShare`), and single grade/discount authority (`grade-discounts.ts#GRADE_DISCOUNTS`) are all live. **[source-verified]**

## Previously reported, now resolved

- **Moisture not in the evening prompt cheat-sheet — RESOLVED.** `providers/prompt.ts:453` now adds a "Moisture/equilibrium: check manage_storage status..." hint to the core-tool argument cheat-sheet. **[source-verified]**

**Current finding count: 4** (2 Medium, 2 Low).
