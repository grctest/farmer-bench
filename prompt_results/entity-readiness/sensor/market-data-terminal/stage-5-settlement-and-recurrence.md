# Stage 5 — Settlement and recurrence

## Scope

Purchase posts one cash expense, `sensorResidualCents` prices the device once in NAV, and the terminal persists through the year boundary without becoming a price authority.

## Purchase settlement

| Step | Detail | Source |
|---|---|---|
| Cash + ledger | `payCash(state, 12000, 'Sensor purchase: market_terminal', 'equipment')` posts one balanced entry: debit `equipment` 12,000, credit `cash` 12,000; `finance.cashCents` is derived from the ledger | `src/farmbench/tools/registry/info-economy.ts:392-397`; `src/farmbench/tools/registry/info-common.ts:55-82` |
| Once only | the call is a single handler invocation; duplicates return before `payCash`; there is no recurring fee and no nightly sensor cost | `info-economy.ts:338-358` |
| Owner time | `addOwnerHours` records 0.5 hours against the day's cap | `info-economy.ts:379-385,399` |

## NAV valuation

| Path | Detail | Source |
|---|---|---|
| Primary | `sensorCapitalCents` finds the matching `SENSOR_CATALOG` entry by `sensor.sensorId`; if active and not past `installedAt + lifetimeDays` it adds `definition.costCents` (12,000) once | `src/farmbench/engine/scoring.ts:389-410` |
| Fallback | when no catalog definition matches, `sensorResidualCents(sensor.kind)` is used; the mirror kind `imagery` maps to `market_terminal` → 12,000 | `scoring.ts:389-410`; `info-sensors.ts:272-284`; `info-records.ts:34-35` |
| Haircuts | holding basis 1.0 (12,000); forced liquidation 0.5 (6,000) | `scoring.ts:1178,1210`; `NAV_BUCKET_BASES.sensors = 'basis'` at `scoring.ts:151` |
| No mint | purchase debits 12,000 cash and adds a 12,000 asset at par, so NAV is unchanged (forced-liquidation NAV falls by 6,000) | `scoring.ts:389-410`; `info-economy.ts:392-397` |
| Expiry | after `lifetimeDays` (1,825) the sensor stops carrying residual value in `sensorCapitalCents` | `scoring.ts:397-408` |

Known helper drift: `sensorResidualCents('market_terminal')` returns 0 because the `catalogId` map contains `imagery` but not `market_terminal` (F3). The live scoring path is unaffected because it looks the catalog up by `sensorId` first.

## Persistence through the year boundary

- Sensors are stored on `extendedSystems.infoNetwork.sensors` and mirrored to `state.sensors`; no year-rollover code clears or revalidates either array (`rg` over `src/farmbench/engine` finds no rollover reset).
- Freshness uses the 365-day absolute-date helper (`info-date` arithmetic): `expiresYearIndex`/`expiresDay` are computed at install and checked with `infoNotExpired`, which is inclusive (`expires` today still active).
- The 1,825-day lifetime guarantees the terminal survives a full 1,365-day (one crop-year) run if bought on or after day 1.
- The sensor's residual value continues while active and unexpired; it never resets and never re-bills.

## No price authority

- The terminal only modulates advice noise. The engine quote remains the settlement authority; `sell_spot` and the contract rails clip any signal effect to ±`ADVICE_SALE_PRICE_CAP_BPS` (100 bps).
- `adviceObservation` publishes a value/band derived from published parameters, and the sale path re-derives the engine quote itself (`spotQuoteForLot`/`settleSpot`), so a terminal cannot set a price, only refine an information input.
- Advancing the clock never changes prices from a sensor: the price path is `markets.ts#stepMarketPrices` and `market-rhythm.ts#advanceMarketRhythmNight`, independent of the sensor list.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| One cash expense (12,000c) and one balanced ledger entry per purchase | source-verified | `info-common.ts#payCash`; `info-economy.ts:392-397` |
| NAV residual is the catalog cost once, hot (12,000) / forced liquidation (6,000) | source-verified | `scoring.ts#sensorCapitalCents`; `FORCED_LIQUIDATION_HAIRCUTS.sensors` |
| Expiry removes residual NAV after the catalog lifetime | source-verified | `scoring.ts:397-408`; `info-sensors.ts#sensorCatalogExpiry` |
| No year-boundary reset of installed sensors | source-verified | `src/farmbench/engine/info-state.ts#InstalledSensor`; `rg` on rollover code |
| Sensor never becomes a price authority | source-verified | `markets-tool-sell-spot.ts:697-716`; `market-advice.ts:563-600` |
| Prior test `buying a sensor never mints NAV (seed 1)` included `market_terminal` | committed-artifact | `tests/unit/tools/information-economy.test.ts:63-87` |
| Prior test `sensor capital residual` proved fresh vs expired NAV | committed-artifact | `tests/unit/engine/enh-slice-28.test.ts:236-280` |

## Findings touching this stage

- **F3 (Low)** — `sensorResidualCents('market_terminal')` returns 0 (latent fallback gap).
- **F7 (Low)** — no removal path; expired records accumulate in `infoNetwork.sensors` and in `get_sensors.expired`.

## Outcome

Settlement and recurrence are functional in source: one cash debit, one NAV residual (with forced-liquidation haircut), persistence across the year boundary, and no price authority.

