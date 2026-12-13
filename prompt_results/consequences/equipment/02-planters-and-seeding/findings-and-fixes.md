# Findings and fixes

Severity-ranked. Source-verified unless marked. Runtime at seeds 1/2/3 and
365/730 days: **not re-probed**.

## Resolved since prior audit

Prior run in this folder is historical only; re-adjudicated against current
source.

| Prior id | Prior claim | Current adjudication | Evidence |
|---|---|---|---|
| FB-EQ02-01 | Seed contamination consequence advertised but not implemented | **Partially resolved.** Readers now exist (`seedLotContaminationShare`, `seedLotExitGate`, folded into `seedLotEstablishmentFactor`). The producer and every outlet caller are still missing → carried as P2-01. | [[src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor]], [[src/farmbench/engine/crop-completion.ts#seedLotExitGate]] |
| FB-EQ02-02 | Planter service shares the full-condition-heal quote | **Still open** (P2-06, same root as audit 01 F1) | `runScheduledMaintenance` in [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| FB-EQ02-03 | Planter calibration notice path differs from till/tyre | **Resolved for the planter.** The plant order is exempt from the guard and the notice fires. The till/tyre path was fixed too; spray remains open (audit 01 F12). | `applyCalibrationConsequences` |
| NEW-01 | Seed-contamination stamp has a reader but no producer; exit gate has no outlet caller | **Still open** (P2-01) | see below |

---

## P2-01 (High) — Seed-lot contamination has no producer and its exit gate has no outlet

- **Evidence:** source-verified.
- **Location:** `SeedLotState.contamination`
  ([[src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind]]);
  readers [[src/farmbench/engine/crop-completion.ts#seedLotContaminationShare]],
  [[src/farmbench/engine/crop-completion.ts#seedLotExitGate]],
  [[src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor]];
  unused remediation constant `SEED_REMEDIATION_COST_CENTS`.
- **Cause:** no code writes `contamination`; no outlet (sale, donation, feed
  diversion, insurance, salvage, collateral) calls `seedLotExitGate`.
- **Consequence:** a contaminated lot cannot be created, cannot debit
  establishment, and cannot be refused or max-docked at any buyer. The
  contamination half of the failure matrix is dead end-to-end.
- **Exact fix:** stamp `contamination` where a tainted source is known (seed
  intake from refused/flooded grain, tender cleanout failure, chemical
  carryover) and call `seedLotExitGate` at planting and every lot exit; expose
  the paid remediation (`SEED_REMEDIATION_COST_CENTS`) as the clearing action.
- **Positive regression:** lot stamped `{kind:'flood', sharePct:0.6}` plants
  with a 0.4 establishment factor and is max-docked/refused at each exit; paid
  remediation clears it.
- **Negative regression:** clean lot plants at factor 1 and exits `SEED_CLEAN`;
  a caller argument cannot clear a persisted stamp.

## P2-02 (High) — `clean_implement` is unregistered and planter fouling has no caller

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry]];
  helpers [[src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct]],
  [[src/farmbench/tools/registry/machinery-logistics.ts#implementCleaningGate]];
  registration [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]].
- **Cause:** the entry is never imported; the fouling helpers have no callers
  outside their file. `lat.md/machinery-labor.md` advertises a 0.5 refusal.
- **Consequence:** meters/discs/openers/seed boxes cannot foul, cannot be
  refused and cannot be cleaned; no history field is written.
- **Exact fix:** register the tool, call `implementCleaningGate` at plant
  settlement, fold fouling into fuel/wear, and add a same-day or once-key guard.
- **Positive regression:** ≥0.5 fouling refuses planting with `IMPLEMENT_FOULED`;
  paid cleanout (2,500c once) clears it and stamps history.
- **Negative regression:** a repeat cleanout the same day posts no second
  charge; fouling cannot clear without the paid action.

## P2-03 (Medium) — Cancelling an active plant order loses dispatch-consumed seed without reversal

- **Evidence:** source-verified.
- **Location:** `cancel_work_order` ([[src/farmbench/tools/registry/scheduler.ts]]);
  seed consumption at dispatch [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]];
  [[src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder]].
- **Cause:** seed is consumed and expensed when the order is dispatched;
  cancellation only releases bindings and restores transplant batches. No
  `reverseWorkOrderCosts` or inventory restore is called.
- **Consequence:** the farm pays seed and loses inventory with no crop and no
  offsetting asset. `seedSettled` remains true so the order cannot re-settle.
- **Exact fix:** on cancellation of an unsettled-completion plant order, reverse
  the seed posting and restore the consumed lots (or defer consumption to
  planting completion).
- **Positive regression:** cancel after dispatch restores the seed lots and
  reverses the `seed`/`inventory` entry exactly once.
- **Negative regression:** completing the order leaves the seed consumed; a
  second cancel/replay posts nothing.

## P2-04 (Medium) — Specialist potato planter is not required and is dominated

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]
  (crop-scope check only when the bound planter publishes a scope);
  catalog rows `equipment.json` (`potato_planter_4row` 3 ac/h, 150 hp, 28-day
  lead; `planter_8row` 5 ac/h, 75 hp).
- **Cause:** an empty `crop_scope` is the legacy unrestricted grain planter, so
  the 8-row can plant potato. `potato_planter_4row` is referenced by no source
  file.
- **Consequence:** the specialist is a dominated capital purchase; its scope
  only restricts, never enables.
- **Exact fix:** when a crop publishes a specialist planter, require its scope
  (or price a specialist advantage), and add a real potato-specific settlement
  leg (cut-seed quality, bruising) if the asset is meant to matter.
- **Positive regression:** planting potato with a scoped non-potato planter is
  refused or priced lower.
- **Negative regression:** the potato planter works and keeps its scope.

## P2-05 (Medium) — `TENDER_CLEANOUT_REQUIRED` names the wrong enabling tool

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder]]
  (`enablingTool: 'configure_machine'`).
- **Cause:** `tenderCleanoutVerified` is an argument of `plant_field`; no
  `configure_machine` argument sets it.
- **Exact fix:** name `plant_field` (with the argument) or add the flag to
  `configure_machine`.
- **Positive regression:** the refusal names a tool that can actually satisfy it.
- **Negative regression:** an unrelated machine configuration does not clear the
  refusal.

## P2-06 (Medium) — Planter service is a flat-fee full-condition heal

- **Evidence:** source-verified.
- **Location:** `runScheduledMaintenance` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]].
- **Cause/Consequence:** identical to audit 01 F1: `repairMachine(machine, 100 − condition, 0)`
  plus `outOfService: false`, reached automatically on the 100 h or 500 km clock
  (50 field hours) or on demand.
- **Exact fix:** bounded service gain priced through `repairQuoteCents`, and do
  not clear an active repair's downtime.
- **Positive regression:** overdue planter services once, bounded gain, clocks
  reset, one posting.
- **Negative regression:** service cannot take 40 → 100 for less than the repair
  quote; a broken planter with an active repair is not healed by service.

## P2-07 (Low) — Winterisation readiness advisory is never enabled

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/systems.ts#createStandardSystems]] passes
  only `{ equipment }`; [[src/farmbench/engine/calibration.ts#machineWinterisationDue]].
- **Exact fix:** enable the gate in the live assembly or remove the option and
  the lat claim.
- **Positive regression:** a freezing day with unwinterised planters emits the
  advisory.
- **Negative regression:** winterised or laid-up units emit none.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 2 | P2-01, P2-02 |
| Medium | 4 | P2-03, P2-04, P2-05, P2-06 |
| Low | 1 | P2-07 |
