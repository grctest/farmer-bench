# Findings and fixes — solar-radiation generation farmer

Severity-ranked findings from a source-verified audit of the solar-radiation operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, including the tool registry, schema fallbacks, the `energyUse` agronomy seam, NAV buckets, and the committed reference-year artifact. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files, on `tests/`, and on the working directory for every available `bun` binary; no live model provider was used. Profit findings therefore rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Solar radiation never reaches energy revenue: `solarMj` is generated/forecast but read by no engine or settlement path; settlement sums a flat per-acre contract. | 2, 4, 5 |
| F-02 | **Critical** | `solarMj` is a seed- and regime-invariant day-of-year sine; there are no high- or low-radiation years to reward or punish. | 2, 7 |
| F-03 | High | `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` is a dead band-test target; the live generator never consults it and no solar calibration band exists. | 3 |
| F-04 | High | Settlement is manual and unprompted: no night auto-settlement, no observation alert/deadline, so an agent that never calls the tool books zero energy revenue. | 1, 5 |
| F-05 | Medium-High | No solar/capacity/settlement signal in `FieldObservation` or `enterpriseAlerts`; current-day radiation not publicly readable. | 1, 2 |
| F-06 | **Critical** | Payback is 7.5y solar / 8.75y wind and one-year NAV delta is −$3,300/acre solar: energy capital cannot pay back in a 365-day season. | 4, 6, 7 |
| F-07 | Medium | No energy lifecycle driver, scenario, or radiation counterfactual; scripted/reference runs never convert energy. | 7 |
| F-08 | Medium | `retire_enterprise target='energy'` drops the asset without releasing the decommission `accounts_payable` — a phantom liability survives divestiture. | 4 |
| F-09 | Info (works) | Conversion/settlement are real state mutations; tools registered once and schema-exposed; `energyUse` stops cropping; structures carry NAV; forecast publishes solar intervals; dual-basis scoring. | all |

---

## F-01 — Critical — solar radiation never reaches settled revenue

- **Evidence:** `dailyWeather` produces `solarMj` (`src/farmbench/engine/weather.ts:103,128,139`) and `forecastWeatherWithConfidence` publishes it (`:289,308`), but `grep '.solarMj' src/farmbench/**` finds exactly one reader outside `weather.ts`: the forecast-interval tightener at `src/farmbench/tools/registry/observe.ts:481`. `convertFieldToEnergy` computes only `acres × ENERGY_ECONOMICS[tech].annualRevenueCentsPerAcre` (`diversified-enterprises.ts:377,381-383`) and stores it on `EnergySite` (`:413-423`). `settleEnergyContracts` sums that stored constant (`:499-502`) and posts it to cash (`:503-515`). No radiation, kWh, meter, or weather input exists anywhere in the energy path. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Effect:** identical revenue settles on a 5 MJ winter day and a 20 MJ summer day; the persona's entire edge is inert. This is precisely the "advisory reading behind a flat contract" the prompt tests for.
- **Fix:** add a metered energy-generation seam: store `capacityKw`/`performanceRatio` on `EnergySite`, compute `energyKwhForDay(solarMj, capacityKw, performanceRatio)` on the seeded `weather` stream each night, and accumulate kWh/revenue on the site. Change `settleEnergyContracts` to settle the accumulated metered amount (with a documented contracted floor if a PPA is intended) and return `solarMjSeasonTotal`/`kWhGenerated`. Add a fixed-seed integration test asserting different settled cash for high- vs low-radiation regimes.

## F-02 — Critical — solar is seed- and regime-invariant

- **Evidence:** `const solarMj = Math.max(2, 8 + 12 * Math.sin((day / 365) * Math.PI))` (`weather.ts:128`) takes only `day`. It ignores `seed`, `uniform(...)`, `climateRegimeForYear`/`advanceClimateState`, and `AMES_ANCHOR`. Compare temperature/precipitation at `:120-127`, which do use `uniform` and monthly normals. [[lat.md/weather#Daily weather]] [[lat.md/weather#Climate regimes]]
- **Effect:** season-total radiation is bit-identical across `--seed 1/2/3`; no high/low radiation year can be drawn, so stage-7 profit cannot reward or punish radiation. Solar also ignores rain/cloud conditions in the same daily record.
- **Fix:** draw solar from the `weather` RNG stream with sky coupling, e.g. `clearSky(day) × cloudFactor(seed, day, precipMm, relativeHumidityPct)` via `uniform(seed, 'weather', day, 'solar', 0)`; add climate-regime solar modifiers in `applyClimateRegime`; assert seed-to-seed season-total variance and rain-day curtailment in a seeded test.

## F-03 — High — Ames solar anchor is dead calibration metadata

- **Evidence:** `AMES_ANCHOR.solarMjPerM2PerDay: 15.3` (`calibrated-weather.ts:27`) has no other reference in `src/`; the module header (`:1-5`) says "the live generator keeps its seeded legacy path; these tables are the calibrated targets used by the band tests and scenario toggles." Only `annualPrecipitationMm` is consumed by `amesPrecipitationAnchorGapMm()` (`:38-40`). No solar entry appears in the calibration bands (`validity/calibration.ts#B2_CALIBRATION_DOMAINS`/`D2_CALIBRATION_DOMAINS`, [[lat.md/validity#Calibration and performance]]).
- **Effect:** the agent's "is output anchored to a real climate?" check must answer no; `ENERGY_ECONOMICS.solar.annualRevenueCentsPerAcre` is an uncalibrated provisional constant with no stated irradiation→kWh→price chain or source-register entry. [[lat.md/catalog-domains#Registers and realism data]]
- **Fix:** add `amesSolarAnchorGap()`, scale live clear-sky solar so the 365-day mean matches 15.3 MJ/m²/day within the 10% `CALIBRATED_WEATHER_SOURCE.tolerancePct`, retire the raw sine constant, add a solar calibration band, and source the revenue constant in `SOURCE_REGISTER`/`PROVISIONAL_REGISTER`.

## F-04 — High — settlement is manual and invisible

- **Evidence:** `settleEnergyContracts` is called only from `src/farmbench/tools/registry/diversification.ts:111`; no tick/finance/season system invokes it. The once-per-year guard (`lastSettledYearIndex !== clock.yearIndex`, `diversified-enterprises.ts:487-489`) means a missed call cannot be recovered later in the year. `enterpriseAlerts` (`observe.ts:1965-2100`) has no energy branch; no named deadline or opportunity names `settle_energy_contracts`. [[lat.md/tools#Observations]] [[lat.md/simulation#Tick ordering]]
- **Effect:** an agent that never proactively calls `settle_energy_contracts` books zero energy revenue despite owning a paid-up installation — a silent dead end for a single-season strategy.
- **Fix:** emit an `energy:settlement_due` observation alert with `requires: 'settle_energy_contracts'` while `lastSettledYearIndex !== clock.yearIndex`, and/or auto-settle at year end in `finance/night-context` pipeline via a small system added to `CANONICAL_SYSTEM_ORDER` (keeping hash order in mind, [[lat.md/finance-night#Lending and covenants]]) to avoid double-payment with the manual tool.

## F-05 — Medium-High — no solar or energy observation surface

- **Evidence:** `FieldObservation` (`observe.ts:173-188`) has no solar/radiation/energy fields; the only energy datum in `buildObservation` is the count `diversified.energySites` at `:530-532,1277`. `get_weather_forecast` (`tools/registry/observe.ts:412,445-481`) forecasts future days only; no public tool returns `dailyWeather(seed, clock.day).solarMj`. Schema fallbacks expose no solar argument (`input-schema-fallbacks.json`; `input-schema-fallbacks.ts` has only unrelated pump-energy keys). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the agent cannot log "today's radiation," see installed capacity or contract terms in the compact view, or discover a settlement need without specialized reads.
- **Fix:** add `solarMjToday`, `energyCapacityAcres`, `energyRevenueYtdCents`, `energySettlementDue`, and `energyPaybackYears` to the observation summary and populate from `dailyWeather` + `EnergySite`; add the energy alert from F-04; add a current-day weather read; extend fallbacks with solar/energy keys.

## F-06 — Critical — capital cannot pay back within the season

- **Evidence:** `energyPaybackYears` = 7.5y solar / 8.75y wind (`diversified-enterprises.ts:182-185`). `energyNavDeltaCentsPerAcre` (`:187-202`) = −330,000 c/acre solar and −540,000 c/acre wind after one year of flat revenue; `convert_field_to_energy` echoes this (`:468-469`). NAV honours the pieces: structures resale bucket (`scoring.ts:191-193`), 0.5 forced haircut (`:345`), 1.0 holding (`:366`), decommission payable in obligations. The scored horizon is 365 days (`calendar.ts:4,8`). [[lat.md/scoring#NAV and outcomes]] [[lat.md/core-primitives#Calendar]]
- **Effect:** solar conversion is guaranteed NAV-negative in the only horizon that counts; the agent has no profitable solar decision, and forced liquidation makes the loss worse.
- **Fix:** recalibrate capital/revenue (or add a cost-share/grant receivable) so a one-year NAV delta can be non-negative for at least one technology; source the numbers; recompute payback from metered revenue so it becomes radiation-sensitive; add a regression test that a 100-acre solar conversion with one settlement does not reduce terminal NAV after recalibration.

## F-07 — Medium — no energy scenario, driver, or counterfactual

- **Evidence:** `grep` over `src/farmbench/runner/**` finds no `convert_field_to_energy` or `settle_energy_contracts`; the lone `get_enterprise_status` call in `lifecycle-drivers.ts:685` is in the `aquaculture_year` case. `docs/reference/scripted-year-baseline.json` records only the crop script (one harvested lot, no energy). `scripts/check-reference-year.ts` checks reproducibility, not profitability or radiation sensitivity. [[lat.md/validity-evidence#Baselines]] [[lat.md/runner-scripts]]
- **Effect:** there is no published evidence that a radiation-aware agent beats a naive planter, and no arm in which radiation is the treatment variable.
- **Fix:** add a `solar_radiation_generation` lifecycle driver that converts a field, reads radiation/forecast confidence, settles once, and tracks payback; publish its score band and a high-vs-low-radiation NAV counterfactual alongside the reference artifact.

## F-08 — Medium — divestiture leaves a phantom decommission liability

- **Evidence:** `retire_enterprise target='energy'` (`diversification.ts:296-323`) filters out structures, clears `field.energyUse`, and sets `energySites: []`, but posts no ledger entry; the 10% decommission `accounts_payable` credited at conversion (`diversified-enterprises.ts:396-412`) is never debited/released.
- **Effect:** after a strategic exit the liability remains in `outstandingObligationsCents` while the offsetting asset is gone, silently depressing NAV; an agent cannot cleanly unwind a bad energy investment.
- **Fix:** in the `energy` branch of `retire_enterprise`, post a balanced reversal that debits `accounts_payable` / credits the appropriate account for the site's `decommissionLiabilityCents` and reverses the structure resale, and add a regression test asserting obligations return to pre-conversion levels after divestiture.

## F-09 — Info (verified working, no fix required)

- `convert_field_to_energy` (`diversified-enterprises.ts:352-479`) and `settle_energy_contracts` (`:482-539`) are genuine state mutations with balanced ledger postings, honest rejection codes, and correct once-per-year settlement.
- Tool registration is singular and dispatcher-visible: `diversificationToolEntries` imported at `tools/registry.ts:28`, spread at `:168`; no duplicate tool names; phases M/A/E (and `*` for `get_enterprise_status`).
- Fallback schemas expose the real conversion arguments (`tools/input-schema-fallbacks.json`: `convert_field_to_energy` → `action`, `fieldId`, `field_id`, `technology`). [[lat.md/tool-domains#Schema fallbacks]]
- `energyUse` stops crop development on converted fields (`agronomy.ts:541-549,1176-1183`); energy structures carry NAV resale value (`scoring.ts:191-193`).
- `dailyWeather.solarMj`, `forecastWeather`, and `forecastWeatherWithConfidence` produce valid, varied, interval-bearing solar readings (`weather.ts:103,128,233,277,289,308`), and `get_weather_forecast` is callable (`tools/registry/observe.ts:412`).
- Dual-basis scoring and the 1460-tick four-phase clock are intact (`scoring.ts#scoreFarmRun`; `clock.ts:20`; `calendar.ts:4,8`). [[lat.md/simulation#Phase clock]] [[lat.md/architecture#Rulesets and comparability]]

## Recommended fix order

1. **F-01, F-02** — make radiation seed/sky-sensitive and make a metered kWh amount flow into `settleEnergyContracts`; without this the lens has no treatment variable and no settlement effect (the loop cannot function).
2. **F-03, F-06** — anchor solar to `AMES_ANCHOR` and recalibrate energy economics so payback and one-year NAV delta can be non-negative; otherwise even a working signal loses money.
3. **F-04, F-05** — expose radiation/capacity/settlement-due through observation, alerts and a current-day read so an agent can perceive and act on the signal before the year closes.
4. **F-08, F-07** — make divestiture release the decommission liability, and add a `solar_radiation_generation` driver plus high-vs-low-radiation counterfactual publishing its score band.
5. **F-09** — re-verify the whole loop with `--seed 1` `createSession` + `invokeTool` probes once runtime I/O is restored, and confirm no duplicate/no-op regressions were introduced.
