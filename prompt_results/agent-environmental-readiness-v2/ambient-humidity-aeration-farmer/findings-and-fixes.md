# Findings and fixes — ambient-humidity aeration farmer (current-source re-run)

Severity-ranked, source-first. All claims re-verified against current source. Evidence: **[source-verified]**, **[committed-artifact]**.

## Medium — engine helper still accepts caller-supplied air [source-verified]

`drying.ts#aerateGrainLot:1228-1280` takes `airTemperatureC` (`:1221`) and `relativeHumidityPct` (`:1225`) directly from input with no source attestation. Only the registry layer (`tools/registry/storage.ts#aerateStorage:988-995` → `storage-logistics.ts#storageAirForDay`) enforces weather truth and echoes `ignoredArgs` (`:1015-1023`). Any direct engine caller can declare favourable air.
**Fix:** add a weather-attestation/source field to `AerateGrainInput` and reject `source: 'caller'` in `aerateGrainLot`, keeping pure tests explicitly attested.

## Medium — no full-season aeration profitability evidence [source-verified] [committed-artifact]

`runner/lifecycle-drivers-environmental.ts:1028-1034` prices a lot-value/grade delta (`US No. 1` vs `sample`) as a state-transform proxy; the shipped `scripted_farm_year` driver never aerates, and `docs/reference/scripted-year-baseline.json` shows all seeds unprofitable.
**Fix:** add a driver that aerates wet lots using `storageAirForDay` and compares NAV/cash to a humid control, published as separate evidence.

## Low — free drying when no persisted dryer exists [source-verified]

`tools/registry/storage.ts:760-761` (and `:863`) sets `fuelCostCents = 0` when `persistedDryer === undefined`, so a farm with no dryer state dries at zero fuel cost and has no effective air temperature for heat damage (`drying.ts:659`).
**Fix:** return `NO_DRYER` with an enabling tool, or supply an engine-owned default dryer profile, in `dryBatch`.

## Low — 24 h cap requires multi-call planning [source-verified]

`drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (`:270`) bounds each call; reaching a low equilibrium from very wet grain needs repeated calls and fan cost, with no estimate exposed to the agent.
**Fix:** publish `hoursToTarget` in `aerateStorage` data using inverted `aeratedMoisturePct`.

## Non-findings (verified working)

Seeded humidity (`weather.ts#relativeHumidityForDay:416`), weather-derived equilibrium (`drying.ts#aerationEquilibriumMoisturePct:642`, `#aeratedMoisturePct:660`), fan-cost posting and moisture/quantity/grade mutation (`#aerateGrainLot`), fuel/capacity gates and ledger posting (`storage.ts#dryBatch:611-825`), heat damage with engine-owned ceiling and `heat_damaged` grade (`#heatDamageShare:1053`), and single grade/discount authority are all live. **[source-verified]**

## Previously reported, now resolved (still resolved this pass)

- **Moisture not in the evening prompt cheat-sheet — RESOLVED.** `providers/prompt.ts:456` adds a "Moisture/equilibrium: check manage_storage status…" hint to the core-tool argument cheat-sheet. **[source-verified]**

## Fix order

Caller-air attestation → season aeration lens → dryBatch NO_DRYER → hoursToTarget estimate.
