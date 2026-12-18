# Stage 1 — Identity and economics (`solar`)

**Verdict: Fully functional** (source-verified). The technology, economics, meter profile, cap and status reads are single published authorities with state-derived values.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `solar` is a published energy technology | `diversified-enterprises.ts#ENERGY_TECHNOLOGIES` (`['solar','wind']`), `#isEnergyTechnology` | source-verified | Exposed |
| 900,000¢/acre capital; 120,000¢/acre revenue | `diversified-enterprises.ts#ENERGY_ECONOMICS.solar` | source-verified | Exposed / effective |
| 12 kW/acre, PR 0.8 | `diversified-enterprises.ts#ENERGY_METER_PROFILES.solar` | source-verified | Exposed / effective |
| 20-site bound | `diversified-enterprises.ts#MAX_ENERGY_SITES = 20`; `invariants-extra.ts#assertDiversifiedState` | source-verified | Reachable / durable |
| Status exposes economics with state-derived values | `diversification.ts#diversificationToolEntries` order 136 `get_enterprise_status`; `operations.ts#get_power_status` | source-verified | Observable |

## Complete trace

- **Public tool/action and schema.** `get_enterprise_status` (phase `'*'`, domain `markets`, generated fallback schema; read-only) publishes `energyEconomics` for every `ENERGY_TECHNOLOGIES` entry with `capitalCentsPerAcre`, `annualRevenueCentsPerAcre`, `paybackYears: energyPaybackYears(technology)` and `navDeltaCentsPerAcre: energyNavDeltaCentsPerAcre(technology)`, plus an `energySiteStatus` row per site. `get_power_status` (phase `'*'`, domain `operations`, hand-written `generatedKwh` arg) publishes `exportQuote`, `gridExportShare: ENERGY_GRID_EXPORT_SHARE` and `settlementDueDay: ENERGY_SETTLEMENT_DAYS`.
- **Registration / availability predicate.** Both tools are registered once; neither carries `placeholder`, `agentSafe: false`, `available` nor `prerequisite`, so `providerVisibleTools`/`availableToolsForState` admit them in all phases. `TOOL_BY_NAME` throws on duplicate registration at module load; no duplicate energy name was found.
- **Handler.** `get_enterprise_status` reads `state.extendedSystems?.diversified?.energySites` and `state.structures`; no caller money or kWh enters. `get_power_status` calls `powerAvailable`, `powerExportQuoteCents` and `standalonePowerSurplusKwh` only with state values plus the advisory caller `generatedKwh`.
- **Engine mutation.** None (both are reads). Catalog authorities are module constants; `catalogPowerPrices` falls back to `POWER_BUY_CENTS_PER_KWH = 8` / `POWER_EXPORT_CENTS_PER_KWH = 8`.
- **Scheduler/Night caller.** Not applicable to identity constants. The power seam's derived bucket is produced only by `power-system.ts#applyPowerAvailabilityBucket` on the opt-in `runConfig` path.
- **Persisted state and invariants.** Sites persist in `extendedSystems.diversified.energySites`; the cap is checked both in `convertFieldToEnergy` (`RECORD_CAP_EXCEEDED`) and in `assertStateInvariants → assertDiversifiedState` (throws above `MAX_ENERGY_SITES`).
- **Observation/alert.** All identity values are disclosed by the two status reads; `solarMjToday` is also projected by `observe-views.ts` (stage 4).
- **Ledger/NAV settlement.** Economic identity flows into settlement (`ENERGY_ECONOMICS` revenue, `ENERGY_METER_PROFILES` physics) and NAV (`DIVERSIFIED_RESALE_SHARE`/`DIVERSIFIED_DECOMMISSION_SHARE`), traced in stages 3, 5 and 7.
- **Exact source symbols.** `diversified-enterprises.ts#ENERGY_TECHNOLOGIES`, `#ENERGY_ECONOMICS`, `#ENERGY_METER_PROFILES`, `#MAX_ENERGY_SITES`, `#isEnergyTechnology`, `#energyPaybackYears`, `#energyNavDeltaCentsPerAcre`; `power-system.ts#POWER_BUY_CENTS_PER_KWH`, `#POWER_EXPORT_CENTS_PER_KWH`, `#catalogPowerPrices`; `tools/registry/diversification.ts#diversificationToolEntries`; `tools/registry/operations.ts#get_power_status`.

## Findings

None at this stage. The baseline `ENERGY_ECONOMICS.solar` figures match the prompt exactly, and `MAX_ENERGY_SITES = 20` is enforced at write time and by invariants. Economic payback implications are reported separately in stage 10 and `findings-and-fixes.md#SO-ECON-HORIZON`.

[Back to index](README.md).
