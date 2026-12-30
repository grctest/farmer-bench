# 11 — Failure modes and recovery

## Verdict

**Partially functional (source-verified).** Most rejection codes are specific
and non-destructive with `enablingTool` pointers, and retries do not
double-charge. The exceptions are documented in PTS-60-01 (missing attachment
refusal), PTS-60-02 (missing crop refusal), PTS-60-03 (`QUEUED` is not a
persisted queue) and PTS-60-07 (pollinator not blocking in standard mode).

## Failure matrix

| Failure | Code | Gate site | Non-destructive | Enabling tool | Evidence |
|---|---|---|---|---|---|
| Underpowered tractor (attachment bound) | `IMPLEMENT_INCOMPATIBLE` | `checkMachineConfigure`, `machineCapabilityVerdict` | yes, before ledger | `configure_machine` | source-verified |
| No attachment / wrong implement for spray | *(missing)* | `machineCapabilityVerdict` `mountedOperation` excludes spray | — | — | PTS-60-01 |
| High wind / drift | `PRECONDITION_FAILED` + `DRIFT_RISK_EXCEEDED` | `spray_field` `sprayDriftDecision` | yes | `get_drift_risk` | source-verified |
| Wet / frozen field | `PRECONDITION_FAILED` + `TRAFFICABILITY` | `workWindowBlock` / `assessWorkWindow` | yes | `install_tile` | source-verified |
| Missing chemical | `UNKNOWN_ID` / `QUEUED`+`INSUFFICIENT_INVENTORY` | `createSprayWorkOrder` | yes | `order_input` | source-verified (PTS-60-03) |
| Unlabelled product | `LABEL_VIOLATION` (`CROP_UNLABELED`) | `checkStandardSprayBlocks` | yes | `spray_field` | source-verified |
| Expired stock | `EXPIRED_STOCK` | invoice check | yes | (override only) | source-verified |
| PHI / REI / plant-back / buffer | `LABEL_VIOLATION` / `SAFETY_BLOCK` | label checks, activation REI | yes | n/a / override key | source-verified |
| Missing pollinator notice | violation only in standard; `POLLINATOR` block in strict | label checks | record only in standard | `manage_sprayer` (notice) | PTS-60-07 |
| Overdue calibration | `SPRAYER_UNCALIBRATED` notice + waste | `applyCalibrationConsequences` | non-destructive | `calibrate_equipment` | source-verified |
| Grounded sprayer | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | `machineCapabilityVerdict` | yes | `repair_machine` | source-verified |
| Broken sprayer | `MACHINE_OUT_OF_SERVICE` / pause | `machinery-system` broken set | yes | `repair_machine` | source-verified |
| Failed cold start | `COLD_START_REFUSED` (fuelled machines only) | `machineCapabilityVerdict` | yes | `refuel` | source-verified |
| Rejected repair | `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH` | `repair_machine` | yes, before ledger | context-specific | source-verified |
| Failed auction | `not_sold` / `NEEDS_RELIST` | `settle_machine_auction` | yes; one 7,500¢ fee | `relist_machine_auction` | source-verified |
| Lay-up blocked | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` | `lay_up_machine` | yes | `repair_structure` / `sell_machine` | source-verified |

## Retry / rebind behaviour

- Failed `spray_field` returns the original `state`; the retry re-runs the
  label/drift gates and never creates a second spray record.
- Failed activation returns `{ state, code }` (the proposed order may remain
  queued depending on the code); `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT`
  reject without progressing, while capacity failures queue.
- Duplicate spray blocking uses `duplicateSprayForField` (7-day window,
  `DUPLICATE_SPRAY`), so a retry after a completed pass cannot double-spray.
- Deduped ledger keys: repair `repairLedgerOnceKey`, auction
  `auction-failed-fee:<listingId>`, calibration notice
  `NOTICE-SPRAY-CALIBRATION-<year>-<day>-<orderId>`.
- "No rejected job creates pest control, cash or residue": verified for all
  early-return refusals (they `return { state, code }` without mutation).
  The one asymmetry is the `QUEUED` spawn (PTS-60-03) which *does* create a
  booking attempt even though the wrong state is returned.

## Safe-failure guard

`assertStateInvariants` runs after every dispatcher invocation
(`src/farmbench/runner/dispatcher.ts:1660`) and after every tick
(`src/farmbench/engine/tick.ts#runTick`), and `postLedgerEntry` enforces balance
through `assertLedgerBalanced`. A malformed retry cannot leave a misbalanced
ledger or dangling work order.

