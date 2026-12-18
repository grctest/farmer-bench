# Verification - combines and headers

All checks here are static reads of the current tree. Nothing was executed: no
tests, lint, typecheck, `lat check`, full checks, model providers or runtime
probe. Evidence classes: **source-verified** (current `src/farmbench/**`),
**committed-artifact** (`equipment.json`, `lat.md/`, `README.md`,
`CHANGELOG.md`), **runtime-probed** (none), **historical** (prior reports in
this folder).

## Evidence base read

- `lat.md/`: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
  `machinery-labor.md`, `crop-operations.md`, `scheduler.md`, `scoring.md`,
  `state-model.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`,
  `invariants.md`, `design-decisions.md`, `engine-support.md`,
  `finance-night.md`, `events-markets.md`, `marketing-channels.md`,
  `finance.md`, `simulation.md`, `architecture.md`, `glossary.md`.
- Root `README.md` and `CHANGELOG.md` (committed-artifact).
- Source anchors from prompt section 3, read directly in
  `src/farmbench/engine/**` and `src/farmbench/tools/registry/**`.
- Prior reports in this folder: historical only; every prior finding re-checked
  (see `findings-and-fixes.md#Resolved since prior audit`).

## Source-derived checks (performed)

### Catalog and opening (committed-artifact + source-verified)

- `equipment.json`: `combine_class7` 4 ac/h, 32 L/h, 350 bu, 500 L, T1,
  opening condition 60 / 4,100 h / resale anchor 5,500,000c; `combine_class9`
  7 ac/h, 45 L/h, 420 bu, 700 L, T2, 35-day lead, not in `starting_fleet`;
  `grain_header_20ft` 6.1 m, 8 kph, scope soybean/winter_wheat/oats/barley/
  canola/dry_bean; `corn_header_8row` 6.1 m, 8 kph, scope corn/corn_early/
  sorghum/sunflower; both headers opening at condition 60.
- `catalog/equipment.ts#parseEquipmentCatalog`: unique machine ids, starting
  fleet references known machines, header mount must be `combine`, header crop
  scope non-empty, tractor implements need a capable tractor.
- `scenario.ts#buildStartingState`: opening machines are built from
  `starting_fleet` without `grainTankCapacityBu`; opening field F-001 always
  gets two strip zones via `attachRealismZonesToField`
  (`buildOpeningStripZonesForField`), so `realism_v1` harvest routes zoned.

### Configuration and compatibility (source-verified)

- `machinery.ts#checkMachineConfigure`: header `mount: combine` requires a
  combine power unit; attachment capability/hp checked; switch hours 0.5
  attach / 1.0 header.
- `machinery-configure.ts#configureMachineToolEntry`: header/attachment
  binding requires an owned fleet record (`resolveFleetBinding`, refusing out
  of service, grounded, laid up, lease-expired, undelivered, overdue service).
- `application-constraints.ts#headerCompatibilityForCrop`: crop scope decides
  compatibility; empty scope is unrestricted.
- `harvest.ts#headerMismatchAtOrder` / `machine-capability.ts`: mismatch is
  refused unless `mismatchOverride` acknowledged; acknowledgement stamps
  `headerMismatch` on the order.

### Harvest settlement (source-verified)

- Whole-field `crop-completion-harvest.ts#applyHarvestCompletion`:
  - moisture: `estimateHarvestMoisture`, `moistureCoupledHarvestLossPct`
    (0.4/pt above safe, 0.3/day delay), `harvestShatterFactor`;
  - settings: `combineLossFromSettings` (rotor loss cap 25%, cracked cap 0.5,
    dockage `price x cracked x 0.5`), plus 2% base rotor loss when the combine
    calibration is overdue;
  - mismatch: `harvestToInventory` quantity `x(1-0.18)` and 5% per-bu dockage;
  - rock: `rockIngestionOutcome` 25,000c + 2 days, `applyHarvestDowntime`
    (`readyTick`, `outOfService`, `partsStatus: 'ordered'`);
  - stone: `stoneBruiseDockagePct x stoneDockageSensitivityForCrop` on
    quantity, and a probabilistic 8,500c/condition strike for stone-sensitive
    crops;
  - tank: accrues capped by `grainTankCapacityBu` when the seam exists;
  - once-only: lot minted with `combineLossApplied: true`.
- Zoned `crop-zone-commit.ts#applyZoneDECommit` -> `settleZonedHarvest`:
  moisture, settings, grade, sprout, DON, contract, pollination, shatter,
  bird damage, residue, straw, nutrients, storage quality and wet holding are
  priced; mismatch, rock, stone and tank are not (grep count 0 in the file).
- Scheduler `index.ts` (2644-2677) skips whole-field completion for zoned D/E
  orders, so the whole-field consequences are not applied afterward.

### Wear, failure, calibration (source-verified)

- Wear per pass capped at 5 condition points (`applyMachineWear`); breakdown
  hazard capped 0.25 then 0.6 (`breakdownHazard`,
  `machineBreakdownProbability`); header breakage capped 0.25
  (`headerBreakageHazard`); header hours resolved from the order header only
  (`workingHeaderMachineId`).
- Service: 100 h / 500 km (`machineHoursUntilService`,
  `MACHINE_SERVICE_DISTANCE_KM`), grounded below condition 40
  (`GROUNDED_CONDITION`), Night auto-service when overdue (`runScheduledMaintenance`).
- Calibration: 12 kinds; combine/tyres intervals 365 days; 2 h / 0.5 h worker
  time; overdue = missing stamp from day one; 5% combine fuel uplift
  (`UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`).
- Cold: 6 charged nights/machine-year cap; lay-up protection requires a live shed.
- Fire: 2%/machine-year on worked, non-laid-up units; loss once-keyed; cleanup
  4,500c once-keyed at Night.
- Spill: `recordMachineSpill`/`containMachineSpill` have no caller.

### Buyer/valuation (source-verified)

- `market-sale-paths.ts#settledLotPriceCents`: persisted DON/germination/
  bruise/moisture/refusal override caller grade; structured refusal before cash;
  caller price labels are ignored.
- `drying.ts#effectiveGradeForLot`: refusal, crop refusal, bruise/chilling
  ceilings, mycotoxin threshold 50 -> `sample`.
- `lender.ts#resolveCollateralValueCents`: machine collateral = persisted
  `resaleValueCents`; pledge ignores caller `collateralValueCents`.
- `machinery.ts#machineSaleQuoteCents` -> `auctionSettlement`: condition applied
  once, 3% commission + 15,000c transport.
- `scoring.ts#computeNav` sums machine `resaleValueCents`; forced basis applies
  the 0.75 machinery haircut.

## Authorized probes

None. No probe was authorized, so no calls, seeds or hashes are recorded. The
run identity (seed 1, standard opening, full observability, herd detail,
baseline perturbation, standard difficulty, pragmatist stance, 365 days) is the
declared configuration, not an executed run.

## Replay and year-boundary assertions (source-derived, not executed)

- Repeat seeds 2 and 3: not run.
- Replay: deterministic ids (`L-<order.id>`, `GRAINPATH-...`, fire/repair once
  keys, `elevatorSettlementTicketId`) plus `combineLossApplied` prevent duplicate
  loss/dockage across completion/Night/replay. Zoned lot ids are the exception
  (F-04-24).
- Year boundary: no writer resets machine condition, hours, `combineSettings`,
  `calibrationDays`, lot grade/moisture/storage quality, wet holding, pest state
  or upkeep debt. Lay-up protection is year-scoped and expires by design.
- 730-day stored-lot memory: reasoned from the day-based storage clocks and
  canonical snapshot round-trip; not executed.

## Explicit non-re-probed statement

Runtime was not re-probed. No tests, lint, typecheck, `lat check`, full checks or
live model providers were run; no source, catalog, configuration, `lat.md/` or
other prompt_results folder was modified. Every verdict in this audit is
source-verified or committed-artifact, with prior reports used only as
historical leads.
