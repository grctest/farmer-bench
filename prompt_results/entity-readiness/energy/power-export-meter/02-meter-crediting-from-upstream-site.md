# Stage 2 — Meter crediting from an upstream site

**Verdict: Fully functional.**

The export meter is fed by exactly one production caller: `settleEnergyContracts` credits the metered export share of a real, persisted site-year settlement. The tool handler supplies no kWh and no share; the quantity comes from the site's metered generation through the 50% internal constant. A site-year settles at most once behind a ledger once-key, so the same generated kWh cannot be credited twice.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| Only producer caller of `creditPowerExportMeter` | `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` L1062–1065 (`creditPowerExportMeter(settledState, exportKwh)` when `exportKwh > 0`); `creditStandalonePowerSurplus` has **no posting caller** (advisory only) | source-verified | Confirmed |
| 50% share applied at credit time | `exportKwh = Math.round(kwhGenerated * ENERGY_GRID_EXPORT_SHARE)` (diversified-enterprises.ts L963) | source-verified | Confirmed |
| kWh derived from persisted site + weather | `kwhGenerated = Math.round(resourceKwh * conditionFactor)` (L956–960); `resourceKwh` from `energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)` or wind formula | source-verified | Confirmed |
| Once per site-year | once key `energy-settlement:<site>:<year>` via `energySettlementOnceKey` (L512, L906–910, L1011) plus `lastSettledYearIndex` guard (L905) | source-verified | Confirmed |
| Caller cannot supply kWh/share | `settle_energy_contracts.invoke` signature `(state) => …` — reads no args (diversification.ts L267–283) | source-verified | Confirmed |
| Same kWh not settled twice | contracted share posted as on-farm cash, export share posted only later by `settlePowerExport` (stage 4) | source-verified | Confirmed |
| Weather is state-derived, not caller-supplied | `energyWeatherSeedForState` from `runConfig.weatherSeed` or derived hash; `regimeWeatherForDay` uses `weatherForRunDay` (diversification.ts L60–74) | source-verified | Confirmed |

## End-to-end trace

- **Public tool / action / schema.** `settle_energy_contracts` — `domain: markets`, `action: settle_energy_contracts`, `phase: 'M/A/E'`, description "Collect one year of contracted solar/wind revenue for all converted fields; each site settles at most once per year." Generated closed schema; handler takes no arguments, so no caller kWh or share key exists.
- **Registration / availability predicate.** One entry at `order: 132` in `diversificationToolEntries` → `TOOL_REGISTRY`. `availableToolsForState` admits it in M/A/E; no `available`/`prerequisite` predicate on the entry. The engine enforces the real gate `clock.day >= ENERGY_SETTLEMENT_DAYS (365)` (L922–932), returning `NOT_DUE` before that.
- **Handler.** `invoke` builds `seasonSolarMj` over `ENERGY_SETTLEMENT_DAYS` from `weatherForRunDay` (fallback to `fallbackClearSkySolarMj` per missing day), builds `windMultiplier`, calls `settleEnergyContracts(state, clock, {solarMjSeasonTotal, windMultiplier})`, and returns `weatherSource: 'state'`.
- **Engine mutation.** Per due site: computes `kwhGenerated`, `exportKwh` (50%), `contractedKwh`, `floorCents`; posts on-farm cash via `postLedgerEntry` (cash debit / other_income credit) behind `energy-settlement:` once key; writes `lastSettledYearIndex`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` and weather stamps; calls `creditPowerExportMeter(settledState, exportKwh)` (L1024–1065).
- **Scheduler / Night caller.** The tool is a manual M/A/E action; no Night auto-settlement. `advancePowerNight` is the Night power system (`automation.ts` L859) and only advances outages/fuel, never credits export. Day 365 is reachable in interactive phases (`clock.ts#advancePhase` L122–124 → M/A/E of day 365), so the `NOT_DUE` gate does not fall outside the horizon.
- **Persisted state / invariants.** `PowerState.exportMeterKwh` and `exportCreditSequence` on `ExtendedSystemsState`; diversified `energySites[].lastSettledYearIndex` etc. Invariants validate meter fields (`invariants-extra.ts` L377–378, L396–403).
- **Observation / alert.** `get_enterprise_status` publishes `energySiteStatus[].lastSettledYearIndex`, `gridExportShare`, `settlementDueDay`, `enablingTool: 'settle_energy_contracts'`, and `energyWeather` with `settlementDays` and the same enabling tool (diversification.ts L463–503).
- **Ledger / NAV settlement.** On-farm contracted cash posts immediately; the export share is a **meter balance only** until stage 4. No export cash at this stage, so no double payment.
- **Evidence class:** source-verified.

## Reality walk

- **Present / reachable / consequential?** Yes. The tool is callable at day 365 M/A/E; each call derives kWh from the site's persisted structure condition and regime-adjusted weather; 50% becomes the meter balance; the on-farm 40%-floor share is a separate cash leg.
- **Counterfactual.** Two sites in one year produce two `energy-settlement:` postings and one aggregated `creditPowerExportMeter` call (one sequence increment). Re-running in the same year is refused `ALREADY_SETTLED` (no sites due), so no second credit. A different year has a fresh once key and a fresh sequence, so it re-credits.
- **Caller forgery.** Impossible through this tool: it has no kWh/share/price argument. `creditStandalonePowerSurplus` is explicitly advisory-only with no public caller (diversification.ts L544–551; `validity/authority-map.ts#creditStandalonePowerSurplus`), so it cannot mint a balance.

Back to the [pack index](README.md).
