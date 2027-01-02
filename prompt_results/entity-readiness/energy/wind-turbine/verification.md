# Verification — wind turbine site

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/energy-02-wind-turbine.md`.

## Method

1. Read the design docs first: `lat.md/enterprise-economics.md`,
   `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/scoring.md`,
   `lat.md/finance-night.md`, `lat.md/environmental-systems.md`,
   `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
   `lat.md/tool-plumbing.md`, plus `README.md` and `CHANGELOG.md`.
2. Traced the public surface from `TOOL_REGISTRY` through
   `providerVisibleTools` / `availableToolsForState` / `exportToolSchemas`,
   `validateToolArgs` + `normalizeToolArgKeys`, `invokeTool`/`invokeToolCore`,
   each handler, its engine mutation, the `tick.ts#runTick` systems (notably
   `systems.ts#settleEnergyAtYearEndNight` in the `finance` slot), observation,
   scoring and `assertStateInvariants`.
3. Checked caller sets for the named helpers and confirmed one registration per
   energy tool (local import check for 7 tool names).
4. Hand-checked a small set of pure boundary helpers (schema validation for
   `convert_field_to_energy` / settlement tools; registry single-entry counts;
   pure weather/wind arithmetic for the fixed seed). These are engine-level
   source checks, not a public-dispatcher probe.
5. No `bun test`, no check chain, no live model provider.

## Evidence-class ledger

| Class | Use in this report |
|---|---|
| `source-verified` | All behaviour claims, symbol anchors, registry/dispatcher/engine/mutation/invariant paths. |
| `source-arithmetic` | Fixed-seed season wind/solar, kWh, floor counterfactual, payback, NAV-delta numbers computed from exported pure helpers/constants. |
| `committed-artifact` | Committed tests cited in each stage (`tests/energy-settlement.test.ts`, `tests/unit/energy-fixes-weather.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`). |
| `runtime-probed` | None. |
| `historical` | Prior finding IDs (EN-WIN-01, EN-WIN-R3) retained for tracking; status re-derived from source. |

## Fixed audit setup

- Seed: `wind-audit-2026`
- Ruleset: `realism_v1`, difficulty standard
- Opening scenario: canonical `buildStartingState` (one 40-acre `F-001`, 10,000,000¢ cash)
- Horizon: 365 days (year 0), then a repeat year 1
- Year-0 climate regime: `neutral` (catalog draw for this seed)

## Availability predicate

None of the six wind-loop tools (`convert_field_to_energy`,
`settle_energy_contracts`, `sell_power_export`, `settle_power_export`,
`get_enterprise_status`, `get_power_status`) has a hidden state prerequisite
beyond session admission, the `M/A/E` phase lock (readouts are `*`), and the
standard opening-domain gate; none is marked placeholder or shadow-registered.
`retire_enterprise` is likewise ungated.

## Key source anchors checked

| Authority | Exists |
|---|---|
| `engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` | yes (line 95) |
| `#ENERGY_ECONOMICS` | yes (99) |
| `#ENERGY_METER_PROFILES` | yes (110) |
| `#ENERGY_CONTRACTED_FLOOR_SHARE` | yes (121) |
| `#ENERGY_GRID_EXPORT_SHARE` | yes (312) |
| `#ENERGY_SETTLEMENT_DAYS` | yes (309) |
| `#MAX_ENERGY_SITES` | yes (286) |
| `#DIVERSIFIED_RESALE_SHARE` / `#DIVERSIFIED_DECOMMISSION_SHARE` | yes (295, 297) |
| `#energyKwhForDay`, `#energyCapacityFactor` | yes (124, 136) |
| `#windResourceMultiplier`, `#windSeasonMeanMs` | yes (160, 166) |
| `#energyConversionQuote` | yes (182) |
| `#convertFieldToEnergy` | yes (823) |
| `#energySeasonSolarMjTotal` | yes (1035) |
| `#settleEnergyContracts` | yes (1061) |
| `#retireDiversifiedEnterprise` | yes (1640) |
| `power-system.ts#POWER_BUY_CENTS_PER_KWH` / `#POWER_EXPORT_CENTS_PER_KWH` | yes (75, 72) |
| `power-system.ts#catalogPowerPrices` | yes (84) |
| `#applyPowerAvailabilityBucket` | yes (252) |
| `#creditPowerExportMeter`, `#powerExportQuoteCents`, `#settlePowerExport` | yes (623, 700, 741) |
| `weather.ts#DailyWeather`, `#dailyWeather`, `#REGIME_SOLAR_WIND`, `#weatherForRunDay` | yes (145, 460, 2244, 2109) |
| `calibrated-weather.ts#AMES_ANCHOR` (solar 15.3) | yes (19) |
| `observe-views.ts#solarMjToday` | yes (5695) |
| `scoring.ts#structureWriteDownCents`, `#computeNav`, `#computeDetailedNav` | yes (467, 1141, 2045) |
| `systems.ts#settleEnergyAtYearEndNight` | yes (146) |
| `tick.ts#runTick` | yes (67) |
| `state/invariants.ts` → `state/invariants-extra.ts#assertDiversifiedState` | yes (157, 292) |
| `tools/registry/diversification.ts` energy tools + `get_enterprise_status` | yes (218, 289, 337, 349, 460, 701) |
| `tools/registry/operations.ts#get_power_status` | yes (1045) |

## Fixed-seed arithmetic record

Evaluated the exported pure helpers (no dispatcher, no state mutation):

| Seed | Year-0 regime | Mean wind (m/s) | Multiplier | Metered kWh/acre | Contracted cash | Total metered cash |
|---|---|---:|---:|---:|---:|---:|
| `wind-audit-2026` | neutral | 4.279 | 0.7132 | 13,120 | 52,480¢ | 104,960¢ |

- Contracted floor = `160,000 × 0.4 × 0.5 = 32,000¢`; below-floor
  counterfactual (multiplier 0.4): contracted cash 29,432¢ → floor pays 32,000¢.
- 365-day NAV change (capital −1,400,000, liability −140,000, resale
  +840,000, revenue +104,960) = **−595,040¢**.
- Simple payback = 1,400,000 / 104,960 ≈ 13.34 years vs published 8.75.

## Validation checks performed (engine-level, not dispatcher)

- `validateToolArgs` accepts `convert_field_to_energy` with `technology` +
  `fieldId` (or `field_id`) and optional `acres`.
- `validateToolArgs` accepts forged `solarMj`/`windMs`/`year` on
  `settle_energy_contracts` and `exportKwh`/`priceCents` on `sell_power_export`;
  the handler does not read them.
- `findTool` returns exactly one registry entry for each of the 7 cited energy
  tools; `providerVisibleTools` includes each.

## Limits / not verified at runtime

- No fixed-seed run through `invokeTool`/`createSession` was executed (would
  require explicit operator authorization). All such claims are source-only.
- No second-year dispatcher run; second-year repeatability is derived from the
  year-scoped once key and `lastSettledYearIndex` guard.
- No storm event simulation; storm damage and repair behaviour is derived from
  `events.ts` / `applyStructureWeatherDamage` / `repair_structure` source.
- No tests were run; committed tests are cited only as existing artifacts.

## Post-implementation verification (2026-01-02)

All findings EN-WIN-02 through EN-WIN-11 were re-checked against the current
working tree. The original audit used `source-verified` / `source-arithmetic`
classes only; the following runtime probes were executed after the fixes.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/wind-turbine-entity-readiness.test.ts` | 10 pass, 0 fail (69 expectations) — covers every EN-WIN finding end to end. |
| `bun test tests/energy-settlement.test.ts tests/unit/energy-fixes-weather.test.ts` | 9 pass, 0 fail. |
| `bun test tests/unit/energy-sales-readiness-53.test.ts tests/unit/engine/solar-array-entity-readiness.test.ts` | 10 pass, 0 fail. |
| `bun test tests/unit/energy-fixes-export.test.ts tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | 23 pass, 2 fail — both failures are pre-existing shared-tree changes to the power-export settlement contract (unrelated to the wind findings). |
| `bunx biome check src/farmbench/engine/weather.ts src/farmbench/engine/diversified-enterprises.ts src/farmbench/engine/observe.ts src/farmbench/tools/registry/diversification.ts tests/unit/engine/wind-turbine-entity-readiness.test.ts` | No errors; only pre-existing warnings in shared files. |

Not run (per parallel-agent instructions): whole-repo `bun run types`,
directory-wide test sweeps, golden/reference regeneration.

### Post-fix arithmetic check

- Neutral audit seed (`wind-audit-2026`), weatherForRunDay season mean wind
  4.110 m/s → multiplier 0.6849 → 12,600 kWh/acre → 100,800¢ contracted +
  export at 8¢.
- Published wind quote (`ENERGY_WIND_CATALOG_MEAN_MS = 4.3`) = 105,470¢/acre
  (4.6% above the metered contract, inside the documented ±5% band).
- Metered payback for a settled 40-acre site = 1,400,000 / 104,960-equivalent
  metered revenue ≈ 13.3 years (not the old 8.75 advisory).
- Whole-field conversion (EN-WIN-02) charges 56,000,000¢ for the 40-acre field
  with `requestedAcres: 1`; a caller without cash receives `INSUFFICIENT_FUNDS`
  without moving cash, ledger or structures.
- Observation at day 365 carries `diversified.energySettlementDue` and the
  `power:energy_settlement_due` alert; after settlement both clear and
  `diversified.powerExportDue` appears; grid-down switches its enabling tool to
  `get_power_status`.
- Storm-damaged wind structure: `repair_structure` cost equals
  `round(resaleBasis × gainApplied / 100)` and restores condition 100 and
  `energyCapacityFactor = 1` without touching the decommission liability.
- `applyClimateRegime(..., 'heat')` wind now equals
  `round(windMs × 0.9)` and matches `applyClimateRegimeState`.

### Known shared-tree noise

`tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` has two failing
assertions produced by parallel workers' power-export settlement changes
(`ALREADY_SETTLED` vs `NO_POWER_EXPORT`, and `OK`/`NOTHING_TO_SETTLE` vs
`PHASE_NOT_ALLOWED`). They are outside the wind scope and were left untouched.
