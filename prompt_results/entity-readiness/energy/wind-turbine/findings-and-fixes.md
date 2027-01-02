# Findings and fixes — wind turbine site

Re-derived from current source on 2026-12-29. Evidence class is `source-verified`
unless noted. No runtime probe was performed.

## Open findings

### EN-WIN-02 — Medium — staged conversion blocks the whole field

A conversion with `acres < field.acres` books capital, capacity and revenue for
the staged acreage but stamps `field.energyUse` on the entire field, so all crop
use stops.

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`,
  `#energyConversionQuote`; the seam type `field.energyUse`.
- **Fix:** either (a) reject `acres < field.acres` with a specific
  `STAGED_CONVERSION_UNSUPPORTED` code and keep the quote/schema honest, or
  (b) store `field.energyUse.convertedAcres` and have agronomy/protection gates
  only exclude the converted fraction. Option (a) is the minimal change.
- **Positive regression:** converting 1 of 40 acres either rejects without
  moving cash/ledger, or leaves the remaining acreage croppable; a full-field
  conversion still blocks cropping and creates one site.
- **Negative regression:** no partial conversion can set `energyUse` while
  moving capital; a failed partial attempt leaves `ledger` and `structures`
  untouched.

### EN-WIN-03 — Medium — no settlement deadline alert

An unsettled energy site has no alert or observation cue for the day-365
settlement; `buildObservation` only publishes site counts and quotes.

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` and
  `src/farmbench/engine/observe-views.ts` (sales/diversified slices);
  `src/farmbench/engine/observe-views.ts` `diversifiedObservationBlock`.
- **Fix:** add a `diversified.energySettlementDue` block derived from sites with
  `lastSettledYearIndex !== clock.yearIndex && clock.day >= ENERGY_SETTLEMENT_DAYS`
  (or proximity), with `enablingTool: 'settle_energy_contracts'`; emit a
  scheduled alert on day 365 and keep `ENERGY_AUTO_SETTLED` as the receipt.
- **Positive regression:** on day 365 (and any earlier day) an unsettled site
  appears in observation with the due day and enabling tool; after settlement
  it disappears.
- **Negative regression:** a settled site produces no alert and no second cash
  posting; an alert never moves cash.

### EN-WIN-04 — Medium — export receivable has no proactive prompt

The export meter can carry a receivable with no alert; the only observation
surface is the `salesView.energyExport` slice (and only when exportable kWh > 0
or a digester exists). There is no direct "settle export" prompt.

- **Where:** `src/farmbench/engine/observe-views.ts` (`slices.energyExport`
  construction, `powerExportQuoteCents`).
- **Fix:** add an explicit `powerExportDue` entry to the observation (kWh,
  tariff, credit, `enablingTool: 'settle_power_export'`) whenever
  `powerExportQuoteCents(state).exportableKwh > 0`, including during a grid
  outage (then point at `get_power_status`).
- **Positive regression:** after a year-end settlement the next observation
  shows the receivable and the enabling tool; after `settle_power_export` the
  receivable is gone.
- **Negative regression:** no exportable meter means no prompt; a grid outage
  does not let the prompt settle or mint credit.

### EN-WIN-05 — Medium — published wind economics overstate metered physics

`ENERGY_ECONOMICS.wind.annualRevenueCentsPerAcre = 160_000` is quoted as
`annualRevenueCents` by conversion and observation, and drives
`energyPaybackYears` (8.75 years) and `energyNavDeltaCentsPerAcre`. On the fixed
seed the metered physics yields 13,120 kWh/acre = 104,960¢ (payback ~13.3
years). The model uses a linear mean wind multiplier and no cubic power curve.

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`,
  `#energyConversionQuote`, `#energyPaybackYears`,
  `#energyNavDeltaCentsPerAcre`, `#windResourceMultiplier`.
- **Fix:** either derive the published quote from the same reference wind model
  (documenting the reference mean-wind / capacity-factor assumption), or rename
  the fields to a clearly labelled advisory (e.g. `advisoryAnnualRevenueCents`)
  and add the regime-aware machine payback once a site exists.
- **Positive regression:** neutral-seed quote revenue is within tolerance of
  the metered settlement (104,960¢ ± documented band), and the payback uses the
  metered kWh once settled.
- **Negative regression:** changing the quote never changes settlement,
  NAV liability, or export credit; no caller value reaches `settleEnergyContracts`.

### EN-WIN-06 — Medium — storm-damaged energy structures are unrepairable

`applyStructureWeatherDamage` reduces an energy site's structure condition and
condition factor persists, but `repair_structure` requires construct work-order
provenance (`constructReady`, `lastConstructWorkOrderId`,
`lastConstructMachineId`) that `convertFieldToEnergy` never stamps.

- **Where:** `src/farmbench/tools/registry/machinery-repair.ts#repair_structure`
  precondition; `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`.
- **Fix:** allow `repair_structure` when the structure id backs an energy site
  (or a digester), bypassing only the construct-provenance gate while still
  requiring the resale-proportional cost and the paid-cash guard; alternatively,
  stamp a synthetic construct provenance record at conversion.
- **Positive regression:** a storm-damaged energy structure can be repaired to
  100, costs `basis × gain / 100`, and `energyCapacityFactor` returns to 1.
- **Negative regression:** repair without cash returns `INSUFFICIENT_CASH`;
  repair at condition 100 returns `STRUCTURE_AT_FULL_CONDITION`; repair never
  changes the decommission liability.

### EN-WIN-07 — Low — NAV prices the resale basis, not `energyCapacityFactor`

`structureNavBasisCents`/`structureWriteDownCents` value the structure at the
0.6× resale basis, while `energyCapacityFactor` only enters settlement and
observation. No prospective regime wind multiplier is exposed before
settlement.

- **Where:** `src/farmbench/engine/scoring.ts#structureWriteDownCents`,
  `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`.
- **Fix:** price an energy site's NAV at the condition-scaled resale (or a
  documented DCF) and add `prospectiveWindMultiplier` to the site status.
- **Positive regression:** a site repriced to condition 50 shows a lower NAV
  than at 100; the status shows today's prospective multiplier.
- **Negative regression:** at condition 100 / neutral the NAV equals the 0.6×
  resale basis; changing the displayed multiplier never changes cash.

### EN-WIN-08 — Low — permissive generated schemas on settlement tools

`settle_energy_contracts`, `sell_power_export` and `settle_power_export` get
generated schemas that advertise caller-forged fields such as `solarMj`,
`windMs`, `year`, `exportKwh`, `priceCentsPerBu`. Handlers ignore them
(`settle_energy_contracts` does not echo `ignoredArgs`).

- **Where:** `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`,
  `#sell_power_export`, `#settle_power_export`;
  `src/farmbench/tools/input-schema-fallbacks.json`.
- **Fix:** hand-write a closed inputSchema (`dry_run` only) and return
  `ignoredArgs` for any supplied weather/price/quantity field.
- **Positive regression:** a call with `solarMj`/`windMs`/`exportKwh` returns
  `ignoredArgs` and settles from the state meter.
- **Negative regression:** no supplied value changes kWh, tariff, or cash.

### EN-WIN-09 — Low — hint drift

`get_enterprise_status.energySiteStatus[].enablingTool` always advertises
`settle_energy_contracts`, even after the site is settled; `NOT_DUE` returns
`enablingTool: 'settle_energy_contracts'` (itself).

- **Where:** `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`;
  `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`.
- **Fix:** set the enabling tool to `null` when
  `lastSettledYearIndex === clock.yearIndex`; make `NOT_DUE` return a descriptive
  wait (no tool) or `get_enterprise_status`.
- **Positive regression:** after settlement the status/list shows no pending hint;
  before it does.
- **Negative regression:** the hint never itself triggers a settlement.

### EN-WIN-10 — Low — legacy regime path misses the heat wind multiplier

`REGIME_SOLAR_WIND.heat.windMultiplier = 0.9` is applied by the state path
(`applyClimateRegimeState`), but the legacy `applyClimateRegime` switch has no
heat wind line. Settlement also resolves weather without active heat-dome
hazard events.

- **Where:** `src/farmbench/engine/weather.ts#applyClimateRegime`,
  `#weatherForRunDay`; `src/farmbench/engine/weather.ts#REGIME_SOLAR_WIND`.
- **Fix:** drive both appliers from `REGIME_SOLAR_WIND` (no duplicated switch).
- **Positive regression:** heat regime produces the same wind mean/multiplier
  on both code paths.
- **Negative regression:** neutral regime remains unchanged.

### EN-WIN-11 — Low — invariant does not assert unique energy-site ids

`assertDiversifiedState` checks field membership and value ranges but not unique
`energySites[].id`.

- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`.
- **Fix:** assert unique ids across `energySites` (and digesters) and that each
  site has a backing structure record.
- **Positive regression:** a hand-built duplicate id state throws.
- **Negative regression:** the canonical converted state passes.

## Resolved (verified in current source)

| Id | Status | Evidence |
|---|---|---|
| EN-WIN-01 / WI-01 | Resolved | `retireDiversifiedEnterprise` (target energy) pays the payable once via a once key, clears `field.energyUse`, and removes structures/sites. |
| EN-WIN-R3 / WI-R3 | Resolved | `lastSettledWindMultiplier` is persisted and bounded `[0,2]` in `assertDiversifiedState`. |
| Occupancy caveat | Resolved | `convertFieldToEnergy` returns `FIELD_OCCUPIED` for `enterpriseUse`, perennial blocks, protected structures, pasture, live intercrop and aquaculture ponds. |
| Proration caveat | Resolved | `settleEnergyContracts` computes `operatingFraction = (365 − installedDay + 1)/365` for install-year sites and applies it to resource and floor. |

## Implementation status (2026-01-02)

Implementation-verified against the current working tree. The shared energy
engine had already absorbed several parallel fixes (whole-field conversion
F18-03, metered payback F-09, closed `settle_energy_contracts` schema F-53-4,
storm-damage repair exception, `energyCapacityFactor` NAV write-down SO-02,
unique diversified ids, `NOT_DUE` pointing at `end_phase`); this pass verified
them for the wind entity and added the remaining wind-specific seams.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| EN-WIN-02 | Medium | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts` (`energyConversionQuote` whole-field pricing, `convertFieldToEnergy`) | `tests/unit/engine/wind-turbine-entity-readiness.test.ts` → EN-WIN-02: `acres: 1` on the 40-acre field quotes/charges all 40 acres (`requestedAcres: 1`, `staged: false`); refused partial attempt leaves ledger and structures untouched. |
| EN-WIN-03 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` (`diversified.energySettlementDue` block + type), `src/farmbench/engine/observe-alerts.ts` (`power:energy_settlement_due` alert, added alongside the solar fix) | EN-WIN-03: day-365 observation publishes `siteIds`, `settlementDueDay`, `dueNow: true`, `enablingTool: 'settle_energy_contracts'` and the alert; early day publishes `daysUntilDue: 364` with no alert; after settlement both disappear; no cash moved by observation. |
| EN-WIN-04 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` (`diversified.powerExportDue` block + type), `powerExportQuoteCents` import; alert `power:export_meter` verified in `observe-alerts.ts` | EN-WIN-04: observation shows `powerExportDue` after settlement; grid-down points at `get_power_status` and `sell_power_export` returns `GRID_DOWN` with cash unchanged; after `sell_power_export` the due block and alert clear. |
| EN-WIN-05 | Medium | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts` (`ENERGY_WIND_CATALOG_MEAN_MS = 4.3`, `windCatalogAnnualRevenueCentsPerAcre`, `ENERGY_ECONOMICS.wind` priced from metered physics) | EN-WIN-05: published wind revenue is 105,470¢/acre vs metered 100,800¢ for the neutral audit seed (within ±5%), payback follows the metered kWh once settled (≈13.3 years, not 8.75). |
| EN-WIN-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery-repair.ts` (`repair_structure` storm-damage exception, crew gate; pre-existing) | EN-WIN-06: storm-damaged wind structure repairs for `basis × gain / 100`, restore condition 100 and `energyCapacityFactor = 1`; `INSUFFICIENT_CASH` and `STRUCTURE_AT_FULL_CONDITION` guards hold; decommission liability unchanged. |
| EN-WIN-07 | Low | Implemented and verified | `src/farmbench/engine/scoring.ts` (`energyStructureWriteDownCents` routed through `energyCapacityFactor`), `src/farmbench/tools/registry/diversification.ts` (`prospectiveWindMultiplier` on site status and `energyWeather`) | EN-WIN-07: condition-50 structure lowers NAV by `resale × 0.5`; `energySiteStatus[0].prospectiveWindMultiplier` published; displayed multiplier never changes cash. |
| EN-WIN-08 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` (closed `settle_energy_contracts` schema, ignored-args echo on export settlement; pre-existing) | EN-WIN-08: `settle_energy_contracts({windMs: 12})` returns `VALIDATION_ERROR` and settles nothing; `sell_power_export` ignores forged `exportKwh`/`priceCents`, returns them in `ignoredArgs`, and pays the state meter only. |
| EN-WIN-09 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` (`energySiteStatus[].enablingTool` / `energyWeather.enablingTool` become `null` once settled; `settledThisYear`), `src/farmbench/engine/diversified-enterprises.ts` (`NOT_DUE` returns `enablingTool: 'end_phase'`) | EN-WIN-09: status advertises `settle_energy_contracts` before settlement and `null` after; `NOT_DUE` points at the clock, not itself. |
| EN-WIN-10 | Low | Implemented and verified | `src/farmbench/engine/weather.ts` (`applyClimateRegime` now reads `REGIME_SOLAR_WIND` and `REGIME_ET0_MULTIPLIER` instead of duplicating the switch) | EN-WIN-10: heat regime now yields `windMs × 0.9` on both `applyClimateRegime` and `applyClimateRegimeState`; neutral regime unchanged. |
| EN-WIN-11 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts` (`assertDiversifiedState` unique energy-site/digester ids + structure backing; pre-existing) | EN-WIN-11: duplicate wind site id throws `/energy meter/`; canonical converted state passes. |

### Verification commands run

- `bun test tests/unit/engine/wind-turbine-entity-readiness.test.ts` — 10 pass / 0 fail.
- `bun test tests/energy-settlement.test.ts tests/unit/energy-fixes-weather.test.ts` — 9 pass / 0 fail.
- `bun test tests/unit/energy-sales-readiness-53.test.ts tests/unit/engine/solar-array-entity-readiness.test.ts` — 10 pass / 0 fail.
- `bun test tests/unit/energy-fixes-export.test.ts tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` — 23 pass / 2 fail. Both failures are in the shared `p0-energy-ecosystem-integrity.test.ts` and are pre-existing parallel changes to the power-export settlement contract (`settlePowerExport` now returns `ALREADY_SETTLED` on a same-sequence replay; the dispatcher now returns `OK`/`NOTHING_TO_SETTLE` instead of `PHASE_NOT_ALLOWED`). They are outside the wind findings and were not touched.
- `bunx biome check ...` — no errors on the touched files (pre-existing warnings in shared files only).
- `bun run types` was not executed (whole-repo check disallowed by the parallel-agent instructions).
