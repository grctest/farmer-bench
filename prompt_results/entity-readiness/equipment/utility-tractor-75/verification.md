# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was executed.

## Evidence class declaration

- **source-verified** — every finding and stage claim below is derived from a direct read of the current file/symbol.
- **source-derived arithmetic** — the used-tractor NAV basis (F-UT75-01) and auction value are computed from the published formulas; these prove an arithmetic mismatch, not runtime success.
- **committed-artifact** — checked-in tests were read only to locate intent; they do not establish current runtime status.
- **runtime-probed** — none.

## Probe parameters recorded for any future run

`seed=ut75-audit-2026`, `ruleset=standard`, `openingScenario=standard`, `horizon=365 days / 1460 ticks`.

## Source symbol anchors

| Anchor | File present | Symbol present | Uses in current tree |
|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | read in loader |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | registry/coverage |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | parseEquipmentCatalog |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | applyMachineWear |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | scheduler/machinery-system |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | machineGrounded |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | scheduler/machinery |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | machinery-system/schedule tool |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | buy_machine |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | lease_machine |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | sell_machine |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | machineRepairQuote |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | dealerRepairQuoteCents |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | repair_machine |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | realisticResaleValueCents |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | withRecomputedResale/NAV |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | machineryAuctionQuoteFor |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | sell/auction tools |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | configure_machine |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | scheduler/machinery-system/status |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | applyMachineColdExposure |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | systems assembly |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes (unexported) | Night pass |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes (unexported) | Night pass |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | lay-up tool + Night pass |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | refuel/inputs |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | machineryToolEntries spread |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | TOOL_REGISTRY |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | TOOL_REGISTRY |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation view |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | tick choke point |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | all postings |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | dispatcher + Night |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | coldStartFailureRisk |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | machinery-system |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | TOOL_REGISTRY |
| `src/farmbench/engine/machinery.ts#travelSpeedKphFor` | yes | yes | configure_machine |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | tool schema build |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes (unexported) | every-phase pass |

All 43 anchors resolve. The four unexported symbols are internal Night helpers called from `createMachinerySystem`; unexportedness is not a defect (it was noted by an earlier audit as a documentation drift only).

## Source files cited

- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/fuel-pricing.ts`
- `src/farmbench/engine/transaction-friction.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-foundation.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery-logistics.ts`
- `src/farmbench/tools/registry/machinery-repair.ts`
- `src/farmbench/tools/registry/machinery-auction.ts`
- `src/farmbench/tools/registry/machinery-configure.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`

## lat.md references

All resolved: `lat.md/machinery-labor.md` (incl. `#Machinery wear`, `#Fuel and logistics`, `#Acquisition and auctions`), `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`, `lat.md/simulation.md` (incl. `#Tick ordering`), `lat.md/scheduler.md`, `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/crop-operations.md` (incl. `#Hauling and storage`), `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/tools.md` (incl. `#Observations`), `README.md`, `CHANGELOG.md`.

## What was NOT verified

- No fixed-seed dispatcher run; no `bun test`; no provider. Runtime success, second-season repeatability and economic viability are unproven and marked "not re-probed".
- `prior/` and `probes/` (not present in this folder) were left untouched.

## Summary

- Anchors checked: 43; missing: 0.
- lat.md files checked: 21; missing: 0.
- Findings: 2 Medium, 5 Low; 0 Critical/High.
- Overall verdict: **Partially functional** (technical), economic result not verified.

## Implementation verification (2026-01-02)

Targeted test runs executed against the updated tree (no full suite, tsc or build):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` | pass — 35 pass, 0 fail (includes new F-UT75-02..07 regressions and updated UT75-010 basis) |
| `bun test tests/unit/entity-readiness/equipment-second-grain-truck.test.ts tests/unit/engine/enh-repair-quote-authority.test.ts` | pass — 30 pass, 0 fail (shared road-haul burn and repair-quote regression guard) |

Source deltas verified:

- `src/farmbench/engine/machinery-system.ts` — `roadHaulBurnL` derives a per-km rate from `fuel_l_per_hour / working_speed_kph` when `fuel_l_per_km` is null (F-UT75-02).
- `src/farmbench/tools/registry/machinery-repair.ts` — owner-only yard exemption documented in the tool contract (F-UT75-06); response adds `totalCostCents` and corrected `quoteNote` (F-UT75-07).
- `tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` — new targeted tests for F-UT75-02..07; stale UT75-010 and UT75-012 assertions updated to the live behaviour.

F-UT75-01/03/04/05 already matched the fixed source at verification time and are now regression-covered by the same test file.

All 43 anchors from the original verification still resolve; no new anchor drift was introduced by the edits above.
