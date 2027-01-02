# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run and no source, test, catalog, config or `lat.md/`
file was modified.

## Method

1. Read the mandated docs only: `lat.md/enterprise-economics.md`,
   `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/scoring.md`,
   `lat.md/finance-night.md`, `lat.md/environmental-systems.md`,
   `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
   `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus root `README.md` and
   `CHANGELOG.md`.
2. Started at `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) and followed
   `providerVisibleTools` / `availableToolsForState` → `validateToolArgs` /
   `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
   scheduler/Night → ledger → observation → invariants.
3. Searched every named helper for live callers (not merely declarations).
4. Compared every claim against current source only. Prior report IDs were
   treated as `committed-artifact` for continuity, never as current status.

## Source symbol anchors

| Anchor | File | Symbol / property present | Exported | Live caller(s) | Evidence |
|---|---|---|---|---|---|
| `diversified-enterprises.ts#ENERGY_TECHNOLOGIES` | yes | yes | yes | `diversification.ts`, `observe.ts` | source-verified |
| `diversified-enterprises.ts#ENERGY_ECONOMICS` | yes | yes | yes | `diversification.ts` (`get_enterprise_status`), `energyConversionQuote` | source-verified |
| `diversified-enterprises.ts#ENERGY_METER_PROFILES` | yes | yes | yes | `convertFieldToEnergy`, `settleEnergyContracts`, `observe.ts` | source-verified |
| `diversified-enterprises.ts#MAX_ENERGY_SITES` | yes | yes | yes | `convertFieldToEnergy` (cap), `assertDiversifiedState` | source-verified |
| `diversified-enterprises.ts#convertFieldToEnergy` | yes | yes | yes | `diversification.ts` `convert_field_to_energy` | source-verified |
| `diversified-enterprises.ts#energyKwhForDay` | yes | yes | yes | `settleEnergyContracts` | source-verified |
| `diversified-enterprises.ts#energyCapacityFactor` | yes | yes | yes | `settleEnergyContracts`, `energyPaybackYears`, `get_enterprise_status`, `scoring.ts#uptimeConditionAdjustment` | source-verified |
| `diversified-enterprises.ts#energySeasonSolarMjTotal` | yes | yes | yes | `diversification.ts` tool, `systems.ts#settleEnergyAtYearEndNight` | source-verified |
| `diversified-enterprises.ts#settleEnergyContracts` | yes | yes | yes | `diversification.ts`, `systems.ts` | source-verified |
| `diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE` | yes | yes | yes | `settleEnergyContracts`, `get_enterprise_status`, `energyPaybackYears` | source-verified |
| `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE` | yes | yes | yes | `settleEnergyContracts`, `powerExportQuote`/observation | source-verified |
| `diversified-enterprises.ts#ENERGY_SETTLEMENT_DAYS` | yes | yes | yes | `settleEnergyContracts`, `diversification.ts`, `get_power_status` | source-verified |
| `diversified-enterprises.ts#DIVERSIFIED_RESALE_SHARE` | yes | yes | yes | `convertFieldToEnergy` structure resale, `energyNavDeltaCentsPerAcre` | source-verified |
| `diversified-enterprises.ts#DIVERSIFIED_DECOMMISSION_SHARE` | yes | yes | yes | `convertFieldToEnergy`, `buildDigester` | source-verified |
| `diversified-enterprises.ts#energyWeatherSeedForState` | yes | yes | yes | `diversification.ts`, `systems.ts`, `observe-views.ts` | source-verified |
| `diversified-enterprises.ts#retireDiversifiedEnterprise` | yes | yes | yes | `diversification.ts` `retire_enterprise` | source-verified |
| `weather.ts#DailyWeather` | yes | yes | yes | `dailyWeather`, observers | source-verified |
| `weather.ts#dailyWeather` | yes | yes | yes | `resolveWeatherForDay`, tests | source-verified |
| `weather.ts#REGIME_SOLAR_WIND` | yes | yes | yes | `resolveWeatherForDay` (`{ ...regime, ...REGIME_SOLAR_WIND[kind] }`) | source-verified |
| `calibrated-weather.ts#AMES_ANCHOR` | yes | yes | yes | `solar-normalisation`, `weather.ts` clear-sky | source-verified |
| `observe-views.ts#solarMjToday` | yes | property key, not a function export | n/a | set in `projectFieldBlocks`; typed on `ObservationFieldRow` (`observe.ts:1841`) | source-verified |
| `power-system.ts#creditPowerExportMeter` | yes | yes | yes | `settleEnergyContracts`, `creditStandalonePowerSurplus` | source-verified |
| `power-system.ts#powerExportQuoteCents` | yes | yes | yes | `diversification.ts`, `get_power_status`, `scoring.ts` receivable, `observe-views.ts` | source-verified |
| `power-system.ts#settlePowerExport` | yes | yes | yes | `diversification.ts`, `systems.ts#settleEnergyAtYearEndNight` | source-verified |
| `power-system.ts#POWER_BUY_CENTS_PER_KWH` / `catalogPowerPrices` | yes | yes | yes | `settleEnergyContracts`, `energyPaybackYears`, `powerExportQuoteCents` | source-verified |
| `power-system.ts#GENERATOR_REGISTRATION_KW` / `…_FUEL_L` | yes | yes | yes | infrastructure generator registration | source-verified |
| `tick.ts#runTick` | yes | yes | yes | dispatcher / runner | source-verified |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | energy conversion, settlement, export | source-verified |
| `scoring.ts#computeNav` | yes | yes | yes | runner/NAV callers | source-verified |
| `scoring.ts#computeDetailedNav` | yes | yes | yes | `get_nav_breakdown` | source-verified |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick`, dispatcher, persistence | source-verified |

## Tool registration and availability

| Tool | Domain | Phase | Registration | Availability predicate | Duplicate? |
|---|---|---|---|---|---|
| `convert_field_to_energy` | markets | M/A/E | `diversification.ts:218` (order 131) | none (state-independent) | no |
| `settle_energy_contracts` | markets | M/A/E | `diversification.ts:289` (order 132) | none | no |
| `sell_power_export` | markets | M/A/E | `diversification.ts:337` (order 132.4) | none | no |
| `settle_power_export` | markets | M/A/E | `diversification.ts:349` (order 132.5) | none | documented alias of `sell_power_export`, shares handler + once key |
| `get_enterprise_status` | markets | `*` | `diversification.ts:460` (order 136) | none | no |
| `get_power_status` | operations | `*` | `operations.ts:1045` (order 80) | none | no |

`TOOL_REGISTRY` asserts unique names at construction (`TOOL_BY_NAME` throws on a
duplicate). The `settle_power_export` row is a deliberate second entry sharing
`settlePowerExportTool(state, args, true)`, not a shadow handler; the
`powerExportSettlementOnceKey` prevents a double posting.

## Night and scheduler callers

| Caller | Location | Trigger | Effect |
|---|---|---|---|
| `settleEnergyAtYearEndNight` | `systems.ts:146` (folded into the `finance` tick, `systems.ts:301`) | year-end Night (completed clock phase `night`, day `365`) | settles annual contracts + export meter, emits `ENERGY_AUTO_SETTLED` notice |
| `applyStructureWeatherDamage` | `events.ts:1189` | storm/structure-damage events | lowers structure `condition` and `resaleValueCents`, which reduces future generation through `energyCapacityFactor` |
| `structuresWearNight` | `finance/structure-wear-night.ts` | every 30th day at Night | recomputes `condition`/`resaleValueCents` via `applyStructureConditionWrite` |
| `runTick` | `tick.ts:83` | every phase advance | runs all systems, then `assertSummaryInvariants` + `assertStateInvariants` |

## lat.md references

| Reference | Resolved | Evidence used |
|---|---|---|
| `lat.md/enterprise-economics.md` | yes | Diversified enterprises; energy conversion/settlement description |
| `lat.md/weather.md` | yes | Daily weather; Climate regimes; `REGIME_SOLAR_WIND`; Ames anchor |
| `lat.md/land-water.md` | yes | Farm utilities / power seam |
| `lat.md/scoring.md` | yes | NAV, optional buckets, structure write-downs |
| `lat.md/finance-night.md` | yes | Night structure wear / finance order |
| `lat.md/environmental-systems.md` | yes | storm damage, environmental readiness |
| `lat.md/tool-catalog.md` | yes | diversification tool group |
| `lat.md/tool-domains.md` | yes | registry assembly, availability, schema fallbacks |
| `lat.md/tool-plumbing.md` | yes | dispatcher/handler plumbing |
| `lat.md/tools.md` | yes | registry and dispatcher sessions |

## Summary

- Anchors checked: 30+; missing: 0; zero-caller: 0; unexported: 1
  (`solarMjToday`, which is an observation field key, not an exported symbol).
- Tools: 6 distinct names (5 capabilities + 1 documented alias), 0 duplicate
  handlers, 0 placeholder registrations.
- Runtime probes performed: **0**.
- Evidence classes present in this report: `source-verified` (all current
  claims), `committed-artifact` (prior IDs only), `runtime-probed` (none).

## Post-remediation verification (2027-01-02)

All six open findings were implemented on the shared working tree. Exact
commands run and their results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/solar-array-entity-readiness.test.ts` | **PASS** — 5 tests, 24 expects (SO-02, SO-04, SO-05, SO-06, SO-07) |
| `bun test tests/unit/engine/solar-radiation-readiness.test.ts` | **PASS** — 13 tests |
| `bun test tests/unit/energy-sales-readiness-53.test.ts` | **PASS** — 5 tests |
| `bun test ./tests/energy-settlement.test.ts` | **PASS** — 6 tests |
| `bun test tests/unit/energy-fixes-export.test.ts` | **PASS** — 13 tests |
| `bun test tests/unit/energy-fixes-weather.test.ts` | **PASS** — 3 tests |
| `bun test tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` | **PASS** — 15 tests (incl. F18-03 whole-field conversion / SO-03) |
| `bun test tests/unit/final-cross-invariants-nav.test.ts` | **6 pass, 1 fail** — the one failure is an unrelated pre-existing `assertStateInvariants` manure-storage mass-ledger check in the shared tree (`manure storage mass ledger is missing`), not a diversified/energy failure; the diversified invariant fixtures pass |
| `bunx biome check src/farmbench/engine/diversified-enterprises.ts src/farmbench/engine/state/invariants-extra.ts src/farmbench/engine/scoring.ts src/farmbench/engine/observe.ts src/farmbench/engine/observe-alerts.ts tests/unit/engine/solar-array-entity-readiness.test.ts tests/unit/final-cross-invariants-nav.test.ts` | **No errors** (19 pre-existing shared-tree warnings, mostly `noShadow`) |
| `bunx tsc --noEmit -p <scoped tsconfig covering the 7 touched files>` | **PASS** (exit 0) |

Notes:

- The staged-conversion finding (SO-03) was already resolved by the whole-field
  conversion policy (`F18-03`) present in the tree; verified by the F18-03
  regression tests above.
- Two pre-existing shared-tree failures observed outside this report's scope
  and left untouched:
  `tests/unit/engine/enh-energy-lifecycle.test.ts` (stale `NO_POWER_EXPORT`
  expectation after the replay code moved to `ALREADY_SETTLED`) and
  `tests/unit/final-cross-invariants-nav.test.ts` (manure mass ledger fixture).
