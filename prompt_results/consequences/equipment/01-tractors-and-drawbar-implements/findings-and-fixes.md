# Findings and fixes — tractors and drawbar implements

Severity: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance/valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

- Prior F-T1 (no machine-fire consequence path): RESOLVED. Night ignition `src/farmbench/engine/machinery-system.ts#createMachinerySystem` calls local `rollMachineFireIgnition` under `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY` (0.02), applies `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, settles via local `settleMachineFireLoss`, and cleans up via `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` with `MACHINE_FIRE_CLEANUP_COST_CENTS` (4,500c) and `machineFireRecoveryQuoteCents`. History-preserving, once-only, cash-gated.
- Prior F-T2 (fuel grade/contamination not a persisted gate): RESOLVED. `src/farmbench/engine/machinery.ts#stampMachineFuelQuality` persists grade identity and `#fuelQualityUpliftPct` is consumed in the Night fuel-burn path (`machinery-system.ts`), so wrong fuel prices wear/fuel rather than vanishing.
- Prior F-T3 (no spill creation/containment/cleanup/spread): RESOLVED. `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` plus Night `settleMachineSpills` in `createMachinerySystem`. Containment quote, cleanup cost, spread share and idempotent history all present.
- Prior F-T4 (cleaning has no live state/cost path): RESOLVED. `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct` with `IMPLEMENT_FOULING_REFUSAL_PCT` refusal predicate plus paid `#cleanImplementToolEntry` cleanout with cost posting and idempotency.
- Do not re-assert these gaps; the gates above verify them closed.

## Open findings

### F-T6 — Medium: no drawbar/shank-specific structural hazard

- Finding: structural failure of a drawbar, coupler, shank, tyre or hydraulic shares the generic `applyMachineWear`/`rollBreakdown` condition path. Only headers have a part-specific hazard (`headerBreakageHazard`, `isHeaderMachine`, consumed in `createMachinerySystem`); no tillage-implement equivalent was found, so shank/point breakage cannot price distinct downtime or refuse distinctly from generic wear.
- Exact file/symbol: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#rollBreakdown` (generic); absent tillage counterpart to `#headerBreakageHazard` (header-only).
- Fix: add a tillage-implement breakage hazard keyed by implement id with bounded condition loss, downtime days and work-order gating, mirroring the header seam.
- Positive regression: force a shank failure on `chisel_plow_12ft`; assert part-named alert, downtime, paid repair, single posting.
- Negative regression: normal tillage at correct depth; assert no structural flag, no extra downtime, no alert.

### F-T5 — Low: T3 and high-draft cost surfacing is thin at quote time (carried)

- Finding: `operatorQualifiedForOperation` and the 21-day lead for `row_crop_tractor_300` trace, and `machineWeightFuelUpliftPct` plus `factoryOptionsAdjustments` price ballast/weight, but the pre-work quote/observation does not surface the uplift before draft work commits, so a mis-ballasted heavy draft reads as a free upgrade until fuel settles.
- Exact file/symbol: `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#machineWeightFuelUpliftPct`, `#factoryOptionsAdjustments`; `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`.
- Fix: surface weight/option uplift in the pre-work quote observation so the agent sees priced misuse before committing.
- Positive regression: mis-ballasted heavy draft shows uplift and fuel cost pre-commit.
- Negative regression: correctly ballasted draft shows no uplift line and full work rate.

## Verified as current (not findings)

- 100 h / 500 km service clocks (`MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM`, `machineHoursUntilService`, `machineServiceOverdue`, `machineryNeglectUpliftPct`).
- `tyres` and `cultivator_depth` calibration with overdue fuel uplifts (`calibrationOverdue`, `CALIBRATION_KINDS`, `tyreFuelUpliftPct`, `cultivatorDepthFuelUpliftPct`, `calibrationFuelUpliftPct`) applied in Night (`applyCalibrationConsequences`).
- Attachment gating with `IMPLEMENT_INCOMPATIBLE` (`checkMachineConfigure`, `constructAttachmentGate`, activation path).
- Cold start and exposure (`coldStartFailureRisk`, `machineColdExposureLossPct`, winter-diesel flag, `FUEL_TANK_RESERVE_L` 5 L floor via `fuelBurnAgainstReserve`, `machineFuelBurnL`).
- Repair chain with bounded quotes/delays and netted gain (`repairMachine`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairValueGainCents`, `repairNetNavCents`, shop `orderParts`/`openRepairJob`/`completeRepairJob`, `maintenanceDue`).
- Year-scoped lay-up (`laidUp`, `layUpYearIndex`, shed capacity, draw-back without second charge).
- Custom-hire replacement inside the window (`quoteCustomHireReplacement`, `customHireWindowAvailable`).
- Tillage settlement with clamped depth/spacing and policy (`applyFieldOperationCompletion`, `machinePhysicsForOrder`, `tillagePolicyFor`, `tillagePolicySettlement`, `compactionUplift`, `TILL_SETTINGS_DEFAULTS`).
- Sale/auction/liquidation on condition truth (`machineSaleQuoteCents`, `auctionSettlement`, `forcedLiquidationNav`) and once-only ledger/NAV (`postLedgerEntry`, `computeNav`, `scoreFarmRun`, `advanceWorkOrder`, `completeWorkOrder`, `autoResumeDecision`).
