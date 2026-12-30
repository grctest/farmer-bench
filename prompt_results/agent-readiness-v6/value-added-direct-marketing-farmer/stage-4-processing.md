# Stage 4 — Processing

**Verdict: Fully functional** (source-verified; not runtime-probed).

Scope: `process_harvest_lot` and `process_value_added_batch`. Source-lot consumption, yield ratio,
unit-aware/int kg quantities, labour/energy charges, per-line/day capacity, bounded batches,
positive-quantity graded `processed_*` lots, chain-audit evidence, and rejection rollback are all
implemented and reachable.

## Evidence matrix

| Gate | Tool / schema | Handler & validation | Engine mutation | Persisted state & invariant | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Exposed | `process_value_added_batch` (`lineId`/`line_id`, `lotId`/`lot_id`, `packaged`) | `tools/registry/value-added-processing.ts:116` | `processValueAddedBatch` (`value-added-processing.ts:945`) | alias match via `rawInputProductId` + `inputAliases` (`:221-250`) → `UNKNOWN_PRODUCT` | result data carries `id`, cost, kg, output kg, remaining source and capacity | — | source-verified |
| Exposed | `process_harvest_lot` (`lineId`, `lotId`) | `tools/registry/crop-animal-expansion.ts:109` | `processHarvestLot` (`postharvest.ts:508`) | unit conversion via `lotQuantityKg`/`kgToLotUnit`; refuses work on a graded/processed lot (`ALREADY_GRADED`) | result carries `costCents`, `premiumCents`, `lotId` | — | source-verified |
| Reachable | Gates | — | — | `EXPIRED_PRODUCT` intake gate for graded lots (`:960`); `lotGradeHoldQuarantineBlock` (`:967`); residue-failed `RESIDUE_HOLD_ACTIVE`; pledged `SALE_REQUIRES_LIEN_RELEASE`; `UNSOUND_LOT`; `WITHDRAWAL_BLOCKED` | — | — | source-verified |
| Executed | Capacity | — | `processedDayKey`/`processedTodayKgByLine` | daily capacity `capacityKgPerDay`; `CAPACITY_EXCEEDED` with `remainingKg`; capacity × line condition for post-harvest | `get_value_added_status` and `get_postharvest_status` show used/remaining capacity | — | source-verified |
| Executed | Yield & quantities | — | sees `yieldRatio` | continuous mass lots may be fractional kg; flower bunches floor to whole units; `outputKg = floor(consumedKg * yieldRatio * 1000)/1000`; `outputKg <= 0` → `INVALID_QUANTITY`; post-harvest trims `trimLossPct` | output lot quantity and `processedKg` | — | source-verified |
| Executed | Batch bounds | — | `MAX_PROCESSING_BATCHES = 24` active; monotonic `batchSequence` via `nextSequenceAfter('VAL-BATCH', ...)` | `RECORD_CAP_EXCEEDED` at cap; output id `VAL-LOT-<line>-<year>-<day>-<seq>` unique; batch id `VAL-BATCH-<seq>` | batch list in status | — | source-verified |
| Executed | Cost & value | — | `labourCost = consumedKg * labourMinutesPerKg * 25`; `energy = consumedKg * energyCentsPerKg`; optional packaging 3c/kg and +7 shelf days | refuses `INSUFFICIENT_FUNDS` and `NO_PROVENANCE` before mutation; output value = consumed raw value (grade-scaled) + weaned premium + costs; raw and finished are both in `inventory` | — | `inventory` debit / `cash` credit for total cost (`:1240-1262`); no register-price margin booked | source-verified |
| Executed | Chain audit | — | `recordChainAudit` (`chain-audit.ts:165`) with `VALUE_ADDED_CHAIN` / `VALUE_ADDED_PRODUCTION_DUTY_ID` and evidenceTool `process_value_added_batch`; `dutyEvidenceFor` accepts persisted batch lineage (`chain-audit.ts:120-162`) | `chainAudit.records` row | `get_chain_audit` / verification surfaces | — | source-verified |
| Recoverable | Rejection rollback | — | every refusal returns `{ state, code }` before any mutation; ledger is posted only after all gates; disposal side-effect is guarded to run only after the line is validated | — | data carries enabling tool for `EXPIRED_PRODUCT` | — | source-verified |

## Trace

1. **`process_value_added_batch` request.** The handler first validates that the named line is
   owned (`UNKNOWN_ID` otherwise), so a bad line id cannot trigger the refused-lot disposal side
   effect. It then handles quality-refused perennial fruit / cull flower lots through the paid
   disposal path (`QUALITY_REFUSED`). It reads `packaged` and echoes any caller `grade`/price
   keys in `ignoredArgs`.
2. **Intake gates.** `processValueAddedBatch` resolves the line and source lot, refuses a
   `processed_*`-style graded source that is expired (`EXPIRED_PRODUCT`), a zero/negative
   quantity (`INVALID_QUANTITY`), a held/quarantined/unsound lot, a failed residue test, a pledged
   lot, and an unsound grade. It converts the source quantity to kg (`rawLotQuantityKg`), checks
   the profile aliases, and probes the source herd for an active treatment withdrawal.
3. **Capacity and batch bounds.** Remaining daily capacity comes from the persisted
   `processedDayKey` and `processedTodayKgByLine`; a full line returns `CAPACITY_EXCEEDED` with
   the remaining kg. `activeProcessingBatches` caps live batches at 24
   (`MAX_PROCESSING_BATCHES`).
4. **Consumption and yield.** Consumption is the minimum of the lot and remaining capacity,
   whole units for bunches and continuous for mass units; the output kg is floored to three
   decimals and must be > 0. Labour, energy and optional packaging are summed and refused if
   cash is short. A zero-value source returns `NO_PROVENANCE` (no booking at a register price).
5. **Mutation.** `consumeInventoryQuantity` (`storage-logistics.ts:1036`) reduces the raw lot in
   place or removes it; a new `processed_<kind>` lot is appended with unit `kg`, the carried
   grade (downgraded by `gradeMultiplier(source.grade)`), the raw lot's `residueTestResult` and
   flower `storageQuality`, and `processedFromLotId`. A ledger entry debits `inventory` for the
   total processing cost and credits `cash`. The batch record, monotonic sequence and daily
   capacity counter are written in the same return, then `recordChainAudit` records the duty row.
6. **`process_harvest_lot`.** Gated by line ownership, line condition > 0, lot quantity, lien,
   already-graded check, crop-share reservation, flower/line compatibility, unit conversion and
   daily capacity scaled by condition. It trims `trimLossPct`, mints a collision-checked
   `-GRADED` lot with `gradedAtYearIndex`/`gradedAtDay`/`gradedShelfLifeDays`,
   `gradedSpoiled: false` and `sourceLotId`, and posts labour + utilities to cash. The packhouse
   `premiumCents` is booked as `inventory` debit / `other_income` credit (fair-value write-up, not
   a cash mint); a partial pass leaves a correctly valued raw remainder.

## Findings

- No Critical/High defects in this stage.
- The post-harvest wash/pack profile will accept any lot with a convertible weight unit (e.g. a
  grain bushel lot) — harmless, but a Low guard would tighten the "produce" scope.
- Caller `grade`/price keys are echoed by `process_value_added_batch`; `process_harvest_lot`
  simply never admits them into its handler surface.

