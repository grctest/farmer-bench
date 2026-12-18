# Stage 5 — Contract settlement (`solar`)

**Verdict: Partially functional** (source-verified). One-year settlement is deterministic, caller-proof and exactly-once, with a forced floor; but it is not pro-rated by ownership time and has no proactive deadline alert.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Runs once per site-year | `diversified-enterprises.ts#settleEnergyContracts` due filter + `energySettlementOnceKey` | source-verified | Executed / settled |
| `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` published | `diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE` | source-verified | Exposed |
| Catalog 8¢ buy tariff | `power-system.ts#POWER_BUY_CENTS_PER_KWH`, `#catalogPowerPrices` | source-verified | Exposed |
| Floor prices non-export allocation | `#settleEnergyContracts` lines 965–983 (`floor = annualRevenue × 0.4 × (1 − 0.5)`) | source-verified | Effective |
| Second settlement → `ALREADY_SETTLED`, pays nothing | due filter lines 903–919; `postLedgerEntry` once key | source-verified | Settled / recoverable |
| Day-365 gate → `NOT_DUE` with due day | lines 920–932 | source-verified | Executed |
| No pro-rating / no deadline alert | owner-time absent from due filter; `observe-alerts.ts#namedDeadlines`/`#enterpriseAlerts` have no energy case | source-verified | Gap (SO-SETTLE-TIMING) |

## Complete trace

- **Public tool/action and schema.** `settle_energy_contracts` (order 132, domain `markets`, phase `M/A/E`, generated fallback schema, no caller date/kWh/price argument). Handler signature `invoke: (state) => ...` — the entire argument object is ignored.
- **Registration / availability predicate.** One registration, no `available`/`prerequisite`; day gate lives in the engine.
- **Handler.** Builds `seasonSolarMj` from `regimeWeatherForDay` across 365 days and `windMultiplier`, then calls `settleEnergyContracts(state, state.clock, { solarMjSeasonTotal, windMultiplier })`.
- **Engine mutation.** `due = energySites.filter(site => lastSettledYearIndex !== yearIndex && !hasLedgerOnceKey(energySettlementOnceKey(site, yearIndex)))`. If empty: `NO_ENERGY_SITES` (names `convert_field_to_energy`) or `ALREADY_SETTLED`. If `clock.day < 365`: `NOT_DUE` with `settlementDueDay`/`enablingTool`. Otherwise computes `kwhGenerated` (stage 3), `exportKwh = round(kwh × 0.5)`, `contractedKwh = max(0, kwh − exportKwh)`, `buyCentsPerKwh = catalogPowerPrices().buyCentsPerKwh`, `floorCents = round(annualRevenue × 0.4 × 0.5)`, and pays `max(floorCents, contractedKwh × buyCentsPerKwh)` per site.
- **Scheduler/Night caller.** **None** — there is no Night system calling `settleEnergyContracts`; the agent must call the tool. Revenue therefore never banks if the tool is never invoked.
- **Persisted state and invariants.** One balanced ledger posting per site (`cash` debit / `other_income` credit) with `energy-settlement:<asset-key>:<year>` once key; stamps `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`; `finance.cashCents` recomputed from the ledger. Invariants validate the stamps.
- **Observation/alert.** `get_enterprise_status.energySiteStatus` discloses `settlementDueDay = 365`, `lastSettledYearIndex`, `contractedFloorShare`, `gridExportShare` and `enablingTool: 'settle_energy_contracts'`. No proactive deadline/alert exists (`enterpriseAlerts`, `namedDeadlines` have no energy case), so an agent relying on alerts alone can miss the terminal-day call.
- **Ledger/NAV settlement.** Cash posts once; `other_income` credits; export kWh is credited to `extendedSystems.power.exportMeterKwh` via `creditPowerExportMeter` and is not paid twice (stage 6).
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`, `#energySettlementOnceKey`, `#ENERGY_CONTRACTED_FLOOR_SHARE`, `#ENERGY_SETTLEMENT_DAYS`, `#EnergySettlementWeather`; `src/farmbench/engine/power-system.ts#catalogPowerPrices`, `#POWER_BUY_CENTS_PER_KWH`; `src/farmbench/tools/registry/diversification.ts` order 132; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#enterpriseAlerts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`.

## Forcing the floor (source-derived, not runtime-probed)

With full condition, season total ≈ 15.3 × 365 = 5,584.5 MJ → ≈ 14,892 kWh → contracted ≈ 7,446 kWh → 59,568¢, above the 24,000¢ floor. The floor binds when `contractedKwh < 3,000`, i.e. `kwhGenerated < 6,000` (roughly condition < 40% at the anchor). At zero generation the floor still pays 24,000¢/acre; export cash is then zero because no export was metered. A second call in the same year returns `ALREADY_SETTLED` and posts nothing because `lastSettledYearIndex` and the once key are both set.

## Findings

- **SO-SETTLE-TIMING (Medium)** — see `findings-and-fixes.md`: no ownership-time proration (a day-360 site earns a full season) and no deadline alert naming `settle_energy_contracts`.
