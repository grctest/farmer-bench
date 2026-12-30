# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/consequences/equipment/03-sprayers-and-application.md`.
Method: static source verification (`source-verified`). No runtime test, lint, typecheck or fixed-seed probe was executed.

## Resolved since prior audit

The prior report (historical) recorded one finding:

| Prior id | Prior finding | Status now | Current evidence |
|---|---|---|---|
| F-01 (prior) | `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` "symbol present but not exported" | **Resolved (not a defect)** | `rollMachineFireIgnition` is a deliberate module-private helper in `engine/machinery-system.ts`; it is live-called at `createMachinerySystem` (line ~315, `const fireBurned = rollMachineFireIgnition(next, clock, seed)`), and its effects settle through `settleMachineFireLoss` / `settleMachineFireCleanupsAtNight`. No cross-module consumer or public export is required. The fire path is reachable and implemented, so this is no longer reported as an open gap. |

No other prior findings were carried by the historical report; this audit does not re-assert the prior "not exported" gap.

---

## Findings

### F-01 — High — Spray-residue refusal gate is dead (anti-laundering)

- **Evidence:** `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`, `#RESIDUE_REFUSAL`, `#RESIDUE_REFUSAL_THRESHOLD` (`0.1`), and `#SPRAY_RESIDUE_OVERRIDE_KEYS` are declared and exported but have **zero callers** anywhere in `src/`. Verified by repository-wide search.
- **Consequence:** Everything the engine learns about spray residue — `residueProductId`/`residueMode`, `contaminationByField`, `contaminationByMachine`, a changeover conflict — is never consulted by any sale, donation, feed-diversion, collateral, insurance or salvage outlet. A field with `contaminationFactor > 0.1` or an uncleaned changeover can still sell its crop at full grade. This directly fails gate 8 (valued and refused correctly) and the anti-laundering tests (relabel / alternate buyer / donation / feed diversion / custom spraying / salvage).
- **Exact fix:** In the shared outlet path (`src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`, or the common `settledLotPriceCents` / outlet decision in `market-sale-paths.ts`), invoke `sprayResidueRefusal(state, { fieldId, machineId, productId, overrides })` for crop lots originating from fields with contamination or recent residue, and return `code: RESIDUE_REFUSAL` with `enablingTool: 'manage_sprayer clean'` and `ignoredArgs` echoing any caller override keys. The resolver already exists and already ignores override keys.
- **Positive regression:** seed a field with `contaminationFactor` above `RESIDUE_REFUSAL_THRESHOLD` (via `uncleanOverride` spray), then `sell_spot` — assert refusal `RESIDUE_REFUSAL` with `enablingTool: 'manage_sprayer clean'`; after `manage_sprayer clean` the same call succeeds.
- **Negative regression:** a clean, uncontaminated field sells normally; a caller `residuePct: 0` / `residueCleared: true` argument is echoed in `ignoredArgs` and does not clear the gate.

### F-02 — High — Dirty sprayer can be laundered through asset sale; resale ignores hygiene

- **Evidence:**
  - `src/farmbench/engine/equipment-acquisition.ts#sellMachine` calls `releaseSprayerRegistration(remaining, machineId)` (`sprayer-hygiene.ts#releaseSprayerRegistration`), which deletes the machine's residue record and its `contaminationByMachine` entries at the moment of sale.
  - `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` (`realisticResaleValueCents`) and `#auctionRealisedGrossCents` / `#auctionSettlement` take no hygiene input.
- **Consequence:** Selling a contaminated sprayer both erases its residue history and pays the same price as a clean unit. Gate 5 (persistence) and gate 8 (valued/refused) fail for the sale/ownership-transfer path.
- **Exact fix:** (a) Discount `machineSaleQuoteCents` and `auctionRealisedGrossCents` for a dirty sprayer (e.g. a bounded residue/contamination haircut read from `hygieneFor`), and (b) keep an immutable sold-machine hygiene audit record (or require cleanout before sale) instead of silently dropping the record in `releaseSprayerRegistration`.
- **Positive regression:** set residue on a registered sprayer, call `sell_machine` / `settle_machine_auction` — assert the realised quote is reduced and the audit record persists.
- **Negative regression:** a clean sprayer sells at the unchanged condition-based quote; double `sell_machine` is refused (unknown machine).

### F-03 — Medium — Boom-spill seam is dead and advertises a read-only alert

- **Evidence:** `src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill`, `#containBoomSpill`, `#boomSpillContained`, `#boomSpillRecordId` are exported with **zero callers** in `src/`. `sprayer-hygiene.ts#sprayerHygieneAlerts` still emits a `sprayerhygiene:boomspill:<id>` alert (severity `high`) whose `enablingTool` is `'manage_sprayer status'`, with the in-source comment "Containment has no tool action yet (F-03-08)".
- **Consequence:** An application-time boom release can never occur; the alert is an advertisement for an unreachable state, and no containment action exists. Gate 1, 4 and 7 are incomplete for application-time spill.
- **Exact fix:** produce a boom spill in `engine/crop-operations.ts#applySprayWorkOrder` (seeded, bounded, e.g. on a windscreen/slope event) and register a `manage_sprayer action='contain'` (or reuse `recordMachineSpill`/`containMachineSpill`) so the alert names an actionable `enablingTool`.
- **Positive regression:** force a boom-spill event during a pass, assert `boomSpills[]` grows, the high alert appears, and the containment action posts the once-keyed containment charge.
- **Negative regression:** a normal pass with no spill event adds no boom-spill record and no alert.

### F-04 — Medium — Missing/absent enabling tools and pre-pass calibration observation

- **Evidence:**
  - `engine/machinery-system.ts#applyCalibrationConsequences` emits the `SPRAYER_UNCALIBRATED` notice with no `enablingTool` property.
  - `engine/machinery-system.ts#settleMachineFireLoss` emits the `MACHINE_FIRE` notice with no `enablingTool`.
  - `calibrationOverdue` is not surfaced as a pre-pass observation alert.
- **Consequence:** Gate 6 (observable and actionable) — a text-only agent is told a sprayer was uncalibrated/on fire but the notice does not name the resolving tool (`calibrate_equipment` / `repair_machine`).
- **Exact fix:** add `enablingTool: 'calibrate_equipment'` / `'repair_machine'` to those notice objects, and add a `calibrationOverdue('sprayer'|'tyres')` observation alert naming `calibrate_equipment` with the overdue day.
- **Positive regression:** drive a spray without calibration; assert the observation/notice carries `enablingTool: 'calibrate_equipment'`.
- **Negative regression:** a calibrated sprayer emits no calibration alert/notice.

### F-05 — Medium — Changeover gate can be bypassed when a pull-type sprayer is bound by attachment only

- **Evidence:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` resolves `resolvedSprayer` only from caller `implementId`/`machineId` (`callerUnitIds = [callerImplementId, callerMachineId]`). A pull-type sprayer bound later via `configure_machine`/`activate_work_order attachmentId` (which sets `order.configuredAttachmentId` at activation) is not present in `callerUnitIds`, so `sprayerMachineId` is `''` and `changeoverReason(state, '', productId)` returns `undefined` — the `UNCLEANED_CHANGEOVER` refusal is skipped at booking.
- **Consequence:** A caller can sidestep the creation-time changeover gate for the pull-type asset; residue is still written at completion, so the gate is late/inconsistent.
- **Exact fix:** in `createSprayWorkOrder`, resolve the sprayer from `machine.attachmentId ?? machine.configure?.attachmentId` (and/or from `effectData` state after activation) as well as `implementId`, or move the authoritative changeover check to `activate_work_order` and `applySprayWorkOrder` where the configured attachment is known.
- **Positive regression:** register residue on `sprayer_pull_60ft`, bind it via `configure_machine`, then book a different-mode spray — assert `UNCLEANED_CHANGEOVER`.
- **Negative regression:** a same-mode pass still books; an already-clean changeover still books.

### F-06 — Medium — Residue can be silently dropped when only the power unit is bound

- **Evidence:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` computes `machineId = bookedMachineId ?? order.configuredAttachmentId ?? order.machineId`. When `sprayerMachineId` and `configuredAttachmentId` are absent, it is the tractor id; `recordSprayResidue` calls `registerSprayer`, which rejects a non-sprayer (`deliveredMachine.equipmentId?.includes('sprayer') !== true`) and returns the state unchanged (`sprayer-hygiene.ts#recordSprayResidue` falls back to `state`).
- **Consequence:** If a spray order somehow runs with the power unit as the only bound machine, no residue is recorded and no contamination gate applies — a silent hygiene bypass.
- **Exact fix:** in `applySprayWorkOrder` (and the activation/capability gate), resolve the spray machine from `order.effectData.sprayerMachineId`, `order.configuredAttachmentId`, and `machine.attachmentId`; refuse with `UNCLEANED_CHANGEOVER`/`IMPLEMENT_INCOMPATIBLE` when no spray-capable machine can be resolved instead of silently skipping residue.
- **Positive regression:** a spray order with no resolvable sprayer id is refused; a bound pull-type sprayer writes residue on completion.
- **Negative regression:** self-propelled spray order still writes residue with no behaviour change.

### F-07 — Medium — Auction settlement leaks a hygiene registration and does not release/clean it

- **Evidence:** `src/farmbench/tools/registry/machinery-auction.ts` (settle branch ~line 517) removes the machine from `machinery.machines` without calling `releaseSprayerRegistration` (unlike `equipment-acquisition.ts#sellMachine`).
- **Consequence:** An auctioned sprayer leaves an orphan hygiene record consuming one of the 12 `MAX_SPRAYER_MACHINES` slots; `manage_sprayer status` reports a machine that no longer exists and `cleanSprayer` can still charge 4000c for it.
- **Exact fix:** call `releaseSprayerRegistration` on auction settlement, or (per F-02) retain an explicit sold audit record and exclude orphaned ids from the active cap.
- **Positive regression:** auction a dirty sprayer — assert no orphan `machines[]` entry remains and the cap slot is released.
- **Negative regression:** auctioning a non-sprayer leaves hygiene state untouched.

### F-08 — Low — `sprayEfficacyForField` truncates history to the most recent pass

- **Evidence:** `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` uses `state.workOrders.findLast(...)` — only the last completed `spray_field` order contributes `overapplyPct`/`overlapPct`.
- **Consequence:** After a bad under-dosed/over-applied pass is followed by a second pass, the first pass's efficacy haircut is lost from the agronomy read. Contamination still applies through `sprayEfficacyMultiplier` at completion, but the over/overlap haircut is not cumulative.
- **Exact fix:** carry the most recent efficacy debit as a field stamp on completion (like `rei`/`plantBack`), or evaluate all completed passes within the label window.
- **Positive regression:** two consecutive passes both store their haircut on field state; the read reflects the persisted stamp.
- **Negative regression:** a single clean pass returns factor 1.

### F-09 — Low — `CLEANOUT_LABOUR_HOURS` and `CLEANOUT_WATER_LITRES` are unused

- **Evidence:** `src/farmbench/engine/sprayer-hygiene.ts` exports `CLEANOUT_LABOUR_HOURS = 0.5` and `CLEANOUT_WATER_LITRES = 200`, but `cleanSprayer` never reads them — it only charges the flat `CLEANOUT_COST_CENTS` and never records worker hours or water availability.
- **Consequence:** Cleanout labour/water is not actually settled or gated, contradicting the documented 0.5 h / 200 L profile.
- **Exact fix:** charge the worker hours through the labor path (like `calibrate_equipment`) and gate the water volume against available water, or remove the unused constants.
- **Positive regression:** cleaning a sprayer consumes the documented worker hours and water.
- **Negative regression:** `alreadyClean` remains zero-cost and consumes nothing.

### F-10 — Low — Legal rinsate clears residue but not per-machine contamination

- **Evidence:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` maps `withoutMachineResidue` over machines for `legal === true` but leaves `contaminationByMachine[machineId]` and `contaminationByField` untouched.
- **Consequence:** After a legal rinse the sprayer passes changeover (no `residueMode`) while still carrying field contamination; `cleanSprayer` will still consider it dirty (`hasContamination`) and charge 4000c. This is defensible (rinsing the tank does not clean a contamined boom) but must be documented so operators understand a separate cleanout is required.
- **Exact fix:** either document the two-stage semantics in `manage_sprayer`'s description and alert text, or clear `contaminationByMachine[machineId]` on legal disposal.
- **Positive regression:** a legal rinse clears the changeover block; a subsequent clean clears contamination.
- **Negative regression:** illegal disposal leaves both residue and contamination intact.

---

## Regression scenario matrix

| Id | Scenario | Positive assertion / negative assertion | Source path |
|---|---|---|---|
| N1 | Omit calibration and spray | + overapply/waste posts once and `SPRAYER_UNCALIBRATED` notice exists; − calibrated sprayer posts no waste and no notice | `machinery-system.ts#applyCalibrationConsequences` |
| N2 | Change mode without cleanout (+ override) | + `UNCLEANED_CHANGEOVER` without override, contamination/`efficacyMultiplier` with override; − same-mode still books | `registry-work-orders.ts#createSprayWorkOrder`; `crop-operations.ts#applySprayWorkOrder` |
| N3 | Spray in wind / near neighbour / inside REI/PHI | + drift complaint / label violation / sample grade; − legal in-window pass unaffected | `crop-interventions.ts#applySprayDriftComplaints`; `crop-completion-harvest.ts` |
| N4 | Expired / incompatible product | + `TANK_MIX_INCOMPATIBLE`, `EXPIRED_STOCK`, override recorded; − valid product books | `registry-work-orders.ts#createSprayWorkOrder` |
| N5 | Break boom/pump/tractor mid-application | + `outOfService`, paused order, repair once; − healthy run continues | `machinery-system.ts#createMachinerySystem` |
| N6 | Leave sprayer wet through freeze | + `machineColdExposureLossPct`/`sprayerWaterFreezeRisk` loss; − laid-up machine protected | `machinery-system.ts` cold pass; `machinery.ts#sprayerWaterFreezeRisk` |
| N7 | Carry residue/resistance/spill liability across year | + nothing resets on rollover; − clean assets remain clean | `sprayer-hygiene.ts`; `crop-operations.ts` |
| N8 | Repair/clean/resell/pledge after contamination | + cleaning one does not clear the other; − sale laundering is the open F-02 | `sprayer-hygiene.ts#cleanSprayer`; `equipment-acquisition.ts#sellMachine` |
| N9 | Repeat same mode + off-farm spread + spill once | + `resistanceStampAfterPass`/`crossFieldResistanceUplift` accrue; + `spill-contain` once-keyed; − `farm_only` scope respected | `application-constraints.ts`; `machinery-system.ts#settleMachineSpills`; `infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` |
| P1 | Calibrate, clean, notify before legal application | + higher efficacy/lower drift/overapply; − neglect costs more | `crop-operations.ts`; `sprayer-hygiene.ts` |
| P2 | Legal rinsate + prompt repair | + 1500c once, repair once; − replay refused | `sprayer-hygiene.ts#disposeRinsate`; `machinery-repair.ts` |
| P3 | Winterize and store correctly | + `laidUp`/`sprayerLayUp`, no freeze loss; − unlain takes loss | `machinery-logistics.ts#layUpToolEntry`; `sprayer-hygiene.ts#drainSprayerForLayUp` |

## Evidence class for every finding

All findings are **source-verified**. No finding relies on a runtime-probed result. The negative/positive regression assertions above are code-path expectations to be executed by a later authorized fixed-seed probe.
