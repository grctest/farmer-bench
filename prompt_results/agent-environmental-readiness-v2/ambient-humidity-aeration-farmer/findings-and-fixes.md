# Findings and fixes — ambient-humidity aeration farmer

Severity-ranked, source-first. The prior audit folder was not reused; all claims below were re-verified against current source or a runtime probe.

## Medium — engine helper still accepts caller-supplied air

`drying.ts#aerateGrainLot:1228-1280` takes `airTemperatureC` and `relativeHumidityPct` directly from its input. Only the registry layer (`tools/registry/storage.ts#aerateStorage:983-995` via `storage-logistics.ts#storageAirForDay:213-243`, which does `void overrides`) enforces weather truth and echoes `ignoredArgs`.
**Fix:** add a weather-attestation/source field to `AerateGrainInput` and reject `source:'caller'` in `aerateGrainLot`, keeping pure tests explicitly attested.

## Medium — no full-season aeration profitability evidence

`runner/lifecycle-drivers-environmental.ts:1026-1032` prices a lot-value/grade delta as a state-transform proxy; the shipped `scripted_farm_year` driver never aerates, and `docs/reference/scripted-year-baseline.json` shows all three seeds unprofitable.
**Fix:** add a driver that aerates wet lots using `storageAirForDay` and compares NAV/cash to a humid control; publish as separate evidence.

## Low — free drying when no persisted dryer exists

`tools/registry/storage.ts:858-860` sets `fuelCostCents = 0` when `persistedDryer === undefined`, so a farm with no dryer state dries at zero fuel cost and has no effective air temperature for heat damage.
**Fix:** return `NO_DRYER` with an enabling tool, or supply an engine-owned default dryer profile, at `tools/registry/storage.ts#dryBatch`.

## Low — 24 h cap requires multi-call planning

`drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (`:270`) bounds each aeration call; reaching a low equilibrium from very wet grain needs repeated calls and repeated fan cost, with no estimate exposed.
**Fix:** publish `hoursToTarget` in `aerateStorage` data using inverted `aeratedMoisturePct`.

## Low — moisture not in the evening prompt cheat-sheet

`providers/prompt.ts#buildDayPrompt` appends a core-tool argument cheat-sheet but does not surface current lot moisture/equilibrium next to weather, so a text-only agent needs an extra read.
**Fix:** add a short moisture/equilibrium hint line to the cheat-sheet.

## Non-findings (verified working)

Seeded humidity (`weather.ts#relativeHumidityForDay`, R-verified variability), weather-derived equilibrium (`drying.ts#aerationEquilibriumMoisturePct`, `#aeratedMoisturePct`, R-verified), fan-cost posting and moisture/quantity/grade mutation (`#aerateGrainLot`), fuel/capacity gates and ledger posting (`tools/registry/storage.ts` dry batch), heat damage with engine-owned ceiling and `heat_damaged` grade (`drying.ts#heatDamageShare`, R-verified), and single grade/discount authority (`grade-discounts.ts#GRADE_DISCOUNTS`) are all live.
