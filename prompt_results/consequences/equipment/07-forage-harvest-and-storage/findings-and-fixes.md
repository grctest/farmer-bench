# Findings and fixes

Severity-ranked. Source-verified unless marked. Runtime at seeds 1/2/3 and
365/730 days: **not re-probed**.

## Resolved since prior audit

| Prior id | Prior claim | Current adjudication | Evidence |
|---|---|---|---|
| FB-EQ07-01 | Baler calibration read from the power unit | **Still open** (P7-01) | [[src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion]] reads `order.machineId` |
| FB-EQ07-02 | Wet-bale block has no recovery | **Still open** (P7-02) | `forageLotSaleBlockReason`; no drying action in `manage_forage` |
| FB-EQ07-03 | Emergency feed posts without a cash check | **Still open** (P7-03) | [[src/farmbench/engine/forage.ts#applyForageBudgetClosure]] |
| Shared dust-cleanup / spill / clean_implement gaps | Per audits 01/03/06 | **Still open** (P7-04, P7-05, P7-07) | see below |

Prior ids are re-adjudicated by claim; prior text is not proof.

---

## P7-01 (High) — Baler settlement reads the power unit, not the baler

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion]]
  (`baler = machines.find(m => m.machineId === order.machineId)`); bale-quality
  input from [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]]
  (`progressed.machineId ?? order.machineId` condition);
  [[src/farmbench/engine/calibration.ts#balerCalibrationLossPct]].
- **Cause:** `order.machineId` is the bound tractor; the baler is the attachment
  (`workingMachineId` resolves it for wear and for the `BALER_UNCALIBRATED`
  notice). The settlement never resolves the attachment.
- **Consequence:** `calibrationOverdue('baler', undefined, now)` is true for the
  tractor, so every bale takes the full 6% calibation loss even when the baler is
  calibrated; the bale quality factor is driven by the tractor's condition, not
  the baler's. The notice and the price disagree.
- **Exact fix:** resolve the working implement (`workingMachineId`-equivalent)
  in `applyForageWorkOrderCompletion` and use its `calibrationDays['baler']` and
  condition for both `balerOverdue` and `forageBaleQualityFactor`.
- **Positive regression:** calibrated baler behind a worn tractor produces the
  same quality as calibrated baler behind a fresh tractor, with no 6% loss.
- **Negative regression:** an overdue baler still takes the 6% loss and emits
  `BALER_UNCALIBRATED`.

## P7-02 (Medium) — Wet-bale sale block has no drying/recovery path

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/forage.ts#forageLotSaleBlockReason]]
  consumed by `sell_forage` ([[src/farmbench/tools/registry/markets.ts]]);
  no drying action in [[src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries]].
- **Cause:** moisture ≥ severe (22%) or heating risk blocks sale permanently; bales cannot be dried.
- **Consequence:** the lot is stranded (only rot, combustion or feed can consume it), so the refusal has no legal resolution.
- **Exact fix:** add a paid drying/re-test action for bales (or a forced-sale/salvage outlet at a steep discount), and keep the block until it passes.
- **Positive regression:** a wet bale dried below the band sells at the discounted moisture price.
- **Negative regression:** an undried bale stays refused; a caller moisture label cannot clear it.

## P7-03 (Medium) — Emergency-feed purchase posts without a cash check

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/forage.ts#applyForageBudgetClosure]]
  (`postLedgerEntry` inventory/cash, no `cashCents` guard).
- **Consequence:** the Night pass can drive cash negative to cover a feed shortfall, unlike every other paid action that refuses on insufficient funds.
- **Exact fix:** cap the purchase at available cash (or borrow through the operating line) and emit a shortfall notice for the remainder.
- **Positive regression:** with ample cash the herd is covered and inventory rises.
- **Negative regression:** with low cash, the purchase is bounded and cash never goes negative.

## P7-04 (Medium) — Combustion-risk structure cleanup is unreachable

- **Evidence:** source-verified (shared P6-01).
- **Location:** [[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]]
  has no caller; the explosion notice names it.
- **Exact fix / regressions:** see audit 06 P6-01; forage-specific positive test:
  a bale-fire-damaged structure can be cleaned for 7,500c and the dust/fire risk resets.

## P7-05 (Medium) — Machine spill seam is unreachable

- **Evidence:** source-verified (shared).
- **Location:** [[src/farmbench/engine/machinery.ts#recordMachineSpill]] (no caller).
- **Exact fix / regressions:** see audit 01 F3; forage-specific negative test: fuel burn alone does not create a spill.

## P7-06 (Low) — Mulcher calibration debit has no caller

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct]]
  (no caller); `applyCalibrationConsequences` has no mulcher branch.
- **Exact fix:** apply the bounded residue-incorporation loss on mulch completion and emit a notice.
- **Positive regression:** an overdue mulcher loses the bounded residue share with a notice.
- **Negative regression:** after calibration, no loss and no notice.

## P7-07 (Low) — Implement cleaning is unregistered

- **Evidence:** source-verified (shared).
- **Location:** [[src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry]]
  not imported by [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]].
- **Exact fix / regressions:** see audit 01 F2; forage-specific test: cutterbar/pickup/drum fouling refuses baling until a paid cleanout.

## P7-08 (Low) — Cut-window advice is advisory only

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/forage.ts#forageCutWindow]] (observation/status only).
- **Consequence:** by design; the priced consequence is rain during curing, not a refusal. Recorded so it is not mistaken for a missing gate.
- **Exact fix:** none required; if a hard gate is desired, refuse `mow_forage` when the 3-day forecast is wet.
- **Positive regression:** cutting in a dry window avoids rain hits.
- **Negative regression:** cutting before rain still completes with rain-hit losses.

## P7-09 (Low) — No forage implement is in the opening fleet

- **Evidence:** committed-artifact.
- **Location:** `equipment.json#starting_fleet`.
- **Consequence:** the prompt's "opening instances" do not exist for these four ids; the baseline has no forage capacity and every chain starts with an acquisition.
- **Exact fix:** either add one forage implement to the opening fleet or state the acquisition-first premise in the audit contract.
- **Positive regression:** an opening cutter lets the first cut happen without a purchase.
- **Negative regression:** with no implement, `mow_forage` refuses for lack of bound equipment.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 1 | P7-01 |
| Medium | 4 | P7-02, P7-03, P7-04, P7-05 |
| Low | 4 | P7-06, P7-07, P7-08, P7-09 |
