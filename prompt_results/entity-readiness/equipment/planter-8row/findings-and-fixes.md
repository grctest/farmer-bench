# Findings and fixes — Planter (8-row) (`planter_8row`)

Every active finding below was re-verified against current `src/farmbench/**` on 2026-11-28 and is labelled **source-verified**. No runtime probe was authorized; no success or failure claim is made about a dispatcher run. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material agent friction; Low = localized schema/document/helper drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| config-obs | Medium | Configured state is written but not published by `get_machinery_status` | source-verified |
| planter-opt | Low | Factory-option weight is stamped but the 1 h calibration cost is labour-only | source-verified |
| auction-fee | Low | The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence) | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 2 (3 active).

## Resolved since the prior audit

- **odom-drift — [NOW FIXED] Doc said the 500 km odometer was realism-only** (committed-artifact). The prior audit cited `lat.md/machinery-labor.md:15,60` as claiming `applyMachineOdometer` was `realism_v1`-only. Current `lat.md/machinery-labor.md:61` (updated 2026-11-28 00:39) states the opposite: `applyMachineOdometer` runs in `createMachinerySystem`'s unconditional Night pass in every ruleset, and the realism-only writer is `engine/machinery.ts#recordMachineDistanceKm` (`:1808-1818`). Source `machinery-system.ts:1501-1530` and `machinery.ts:1788-1801` confirm the doc. No longer an active finding: the documentation now matches the live unconditional odometer pass, so the 500 km service clock is honestly advertised in `standard` too.

## config-obs — Medium — Configured state is written but not published by `get_machinery_status`

**Evidence (source-verified).** `configure_machine` persists `configure.{attachmentId,headerId,implementWeightKg,installedOptions,ballastKg,tyrePressureKpa}` (`tools/registry/machinery-configure.ts:500-535`) and the buy handler persists `configure.implementWeightKg`/`installedOptions` (`machinery.ts:1249-1260`). The status projection at `tools/registry/machinery.ts:755-867` exposes `attachmentId`, `headerId`, catalog `payloadTons` (`:848-851`) and `catalogResaleAnchorCents` (`:854-857`) but no `configure` block and no `installedOptions`. `buildObservation` (`engine/observe.ts:2377+`) likewise omits them.

**Impact.** An agent cannot read back trailer/ballast/tyre/option state it paid for, so misconfiguration is discoverable only by rejection; options and implement weight are hidden state.

**Fix (exact symbols).** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` status data map (`:855-867`): add `configure: machine.configure ?? null` and `installedOptions: machine.configure?.installedOptions ?? []`; mirror both keys in `src/farmbench/engine/observe.ts#buildObservation`.

**Positive regression.** A configured unit reports its exact persisted `configure` block and `installedOptions` on the next `get_machinery_status` call, and a compaction/weight consequence can be verified before work.

**Negative regression.** An unconfigured unit reports `configure:null` and `installedOptions:[]`; a forged caller label never changes persisted values.

## planter-opt — Low — Factory-option weight is stamped but the 1 h calibration cost is labour-only

**Evidence (source-verified).** `engine/machinery.ts:956-970` publishes `no_till_coulter` (250 kg/45,000¢) and `precision_seed_meter` (40 kg/85,000¢) gated on `plant`; `configure_machine` (`tools/registry/machinery-configure.ts:500-535`) stamps mass into `configure.implementWeightKg`, which feeds the weight fuel uplift (`machinery-system.ts#regimeFuelUplift`). `calibrate_equipment` (`machinery-logistics.ts:202-294`) consumes `CALIBRATION_WORKER_HOURS.planter = 1` (`calibration.ts:67`) via `payAccruedCents` but posts no explicit `repairs`/`cash` line.

**Impact.** The published '1 h' calibration cost appears only as accrued wages, not as a balanced ledger posting; an agent cannot reconcile a calibration expense line.

**Fix (exact symbols).** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateEquipment` (`:202-294`): post an explicit labour-expense `repairs`/`cash` pair alongside the worker-hour update, or correct the design text to state the hour is charged only as accrued pay.

**Positive regression.** Calibrating a planter consumes exactly 1 worker-hour and one balanced `repairs`/`cash` posting.

**Negative regression.** A laid-up or frozen planter is rejected with `MACHINE_LAID_UP`/`FROZEN` and posts neither hours nor cash.

## auction-fee — Low — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence)

**Evidence (source-verified).** The eight prompts say `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369-465`) posts nothing and returns `relistFeeCents:0`. The tool descriptions at `:33`, `:119` and `:374` state this explicitly, as does current `lat.md/machinery-labor.md:61` (doc updated after the prior audit). The amount is still charged once per failed sale; only the action differs.

**Impact.** An agent following the prompt text cannot predict when the fee is debited; economics are unchanged and no money is minted. Documentation/wording drift, not a source defect.

**Fix (exact symbols).** Prefer correcting the prompt wording; if the prompt is authoritative, move the `AUCTION_RELIST_COST_CENTS` posting from `settle_machine_auction` (`machinery-auction.ts:221-270`) into `relist_machine_auction` (`:369-465`) and add a `feeAlreadyPaid` guard so the fee posts at most once.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
