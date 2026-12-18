# Stage 3 — Equilibrium

Question: does weather move grain moisture toward equilibrium?

## What works

- **source-verified** `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)`
  (`drying.ts:1191-1206`) validates -40..60 °C and 0..100 RH, evaluates
  `4 + RH*0.18 + (20-T)*0.02` and clamps 4..35.
- **source-verified** `aeratedMoisturePct(current, equilibrium, hours, exchangeRate)`
  (`drying.ts:1209-1228`) is `EMC + (current-EMC)*exp(-k*hours)`, so moisture relaxes toward the
  weather equilibrium in either direction.
- **source-verified** `aerateGrainLot` caps hours at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL` = 24 and
  exchange at `AERATION_EXCHANGE_RATE_PER_HOUR` = 0.1 (`drying.ts:598`, `:607`, `:2173-2182`).
- **source-verified** EMC is weather-derived on the live tool path (`storage.ts:1711`,
  `drying.ts:2184-2196`), and the prompt note's "weather-derived equilibrium remains live" is
  correct.

## Gaps

- **source-verified (Medium, AHA-02)** one linear formula serves every crop; no grain type enters
  `aerationEquilibriumMoisturePct` (`drying.ts:1191-1206`), and `grain-handling.json` publishes no
  equilibrium/sorption fields to correct it. Dry bean, corn and oilseed have very different
  sorption isotherms.
- **source-verified (Medium, AHA-02)** wetting is unguarded: when EMC is above lot moisture,
  `aeratedMoisturePct` raises it and `aerateGrainLot` keeps quantity and value unchanged
  (`drying.ts:2188-2227`); the dry-matter identity is silently broken, no warning or refusal exists,
  and no wet-holding clock is started (`clearWetClockIfDry` only clears, `:435-456`;
  `advanceWetHoldingClocks` only advances an existing clock, `storage-logistics.ts:796-846`). The
  aeration result publishes `previousMoisturePct` and `moisturePct` but no direction/delta warning.
- **source-verified (Medium, AHA-05)** `withAerationMetadata` stores the equilibrium even when the
  lot barely moved (`storage-logistics.ts:104`), the target never expires, and
  `mycotoxinRiskIndex` then caps effective moisture at `min(moisture, equilibrium)`
  (`drying.ts:1285-1287`, `:1347-1354`). A short aeration in a dry spell keeps suppressing mould risk
  for the rest of the season; the haul path even copies the target to the received lot
  (`crop-haul.ts:594-609`).
- **source-verified (Medium, AHA-12)** `AERATION_EXCHANGE_RATE_PER_HOUR` = 0.1 gives `1-e^-2.4` ≈ 91%
  approach in one 24 h call (`drying.ts:607`, `:2173-2196`), with no calibration provenance.

## Fix

- Take a crop sorption isotherm (ASABE/extension EMC table or a new `equilibrium` block in
  `grain-handling.json`) instead of one linear formula.
- Warn or refuse when the projected moisture rises, disclose direction and delta in the aeration
  result, and start a wet-holding clock when the lot lands above its catalog safe moisture.
- Stamp the equilibrium with its day, crop and air used, expire it after a bounded window (or when
  moisture/temperature changes), and only cap risk when the lot actually approached it.
- Calibrate or register the exchange rate as provisional.
