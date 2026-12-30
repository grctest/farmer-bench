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
