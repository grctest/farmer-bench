# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/37-food-safety-traceability-farmer.md`.

Method: source verification only. Evidence class `source-verified`; no runtime probe was executed. Rankings: Critical / High / Medium / Low.

| Id | Severity | Status |
|---|---|---|
| H-37-1 | High | Open |
| F-02 | Medium | Open |
| F-03 | Medium | Open |
| F-04 | Medium | Open |
| F-05 | Low | Open |
| F-06 | Medium | Open |
| F-07 | Medium | Open |
| F-08 | Low | Open |

## H-37-1 — High — Finished-good gate misses lineage withdrawal

**What is wrong (source-verified).** `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` and `#processValueAddedBatch` resolve source herds from `sourceLot.sourceHerdId` only. Collected milk, egg and wool lots in `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` stamp only `origin: { herdId }`, never `sourceHerdId`. For those lots `sourceHerdIds` becomes `[]`; `src/farmbench/engine/food-safety.ts#matchingResidueHerds` for a `processed_*` product with empty `sourceHerdIds` returns `[]`, so `matchingWithdrawalActive` returns `false`. A treatment started on the source herd **after** processing is therefore not seen by `finishedGoodSaleGate` (the batch's `sourceWithdrawalUntilTick` snapshot is stale). The same omission occurs in `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` and `#getResidueStatus` and in `#sourceWithdrawalUntilTick` (which falls back to all herds at intake, over-broad in the opposite direction).

**Exact fix.** In `value-added-processing.ts#processValueAddedBatch` and `#finishedGoodSaleGate` and `#sourceWithdrawalUntilTick`, replace the `sourceHerdId`-only lookup with `lotSourceHerdIds(sourceLot, state.inventory)` (import `lotSourceHerdIds` from `food-safety.ts`). In `registry-livestock.ts#collectLivestock`, stamp `sourceHerdId: herdId` on the minted lot beside `origin` (as the processed-meat path already does). In `w3-read-tools.ts#foodSafetyStatusTool` and `quotes.ts#getResidueStatus`, pass `lotSourceHerdIds(lot, state.inventory)` to `matchingWithdrawalActive`.

**Positive regression scenario.** Test: collect milk from H-001 → `process_value_added_batch` → treat H-001 (or start a withdrawal) → assert `finishedGoodSaleGate` returns `WITHDRAWAL_ACTIVE` and `sell_product` rejects the `processed_*` lot with `WITHDRAWAL_ACTIVE`, while an unrelated dairy herd's treatment does not block it.

**Negative regression scenario.** Test: collect milk from H-A with a clean lineage and H-B treated; assert the H-A finished good remains saleable (lineage-scoped, not species-wide) and that a lot with no resolvable source herd still fails `TRACEABILITY_INCOMPLETE` rather than being treated as clean.

## F-02 — Medium — `get_food_safety_status` per-lot `saleBlock` is not sale-gate parity

**What is wrong (source-verified).** `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` computes each lot's `saleBlock` with `finishedGoodSaleBlock({ withdrawalActive: matchingWithdrawalActive(state.livestock, lot.productId, ticks) })` without `sourceHerdIds`. `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` returns `null` for any non-`processed_*` product, so raw residue-tested lots always show `saleBlock: null` even when the sale gate will block them; for `processed_*` lots the omission of `sourceHerdIds` makes `matchingWithdrawalActive` return false, so `WITHDRAWAL_ACTIVE` is never reported (only `TRACEABILITY_INCOMPLETE` can be).

**Exact fix.** In `w3-read-tools.ts#foodSafetyStatusTool` compute the block per lot with `lotWithdrawalProbe(state.livestock, lot, ticks, state.inventory)` plus `traceabilityComplete(lot)` and a product-aware helper (for raw residue-tested products) that returns `WITHDRAWAL_ACTIVE` / `TRACEABILITY_INCOMPLETE`; add `enablingTool` to each lot row.

**Positive regression scenario.** Seed a withdrawal on the lot's source herd and assert `get_food_safety_status` reports `saleBlock: 'WITHDRAWAL_ACTIVE'` (and `traceabilityIncomplete` only for untraceable lots), matching what `sell_product` returns.

**Negative regression scenario.** With a clean lot and an unrelated treated herd, assert `get_food_safety_status` reports no block (lineage-scoped), proving the read is not merely over-conservative.

## F-03 — Medium — Chain-audit duty evidence mapping is mostly unsatisfiable and the response echoes the caller status

**What is wrong (source-verified).** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` compares `order.operation` against `duty.toolNames` or the duty id. Most `LIFECYCLE_CHAINS` duties name public tools (e.g. `fertilise_field`, `manage_livestock`, `sell_product`, `manage_storage`) while `WORK_ORDER_OPERATIONS` uses `fertilize`, `till`, `plant`, `spray`, `harvest`, etc. Only `plant`/`spray`/`harvest` (and the value-added production path) can be evidenced from completed work; the rest fall to `missing` and make `chainAuditReport.traceable` (and the 5,000c clean-audit credit) reachable only by filing `waived` rows. Separately, `src/farmbench/tools/registry/foundation.ts#invokeE2` returns the caller's requested `status` in `data.status` even when `recordChainAudit` persisted `missing`.

**Exact fix.** Add state-derived evidence resolvers to `dutyEvidenceFor` (or map duty `toolNames` to the canonical work-order operations/other persisted truth such as herd/field/ledger records), and return the persisted status from `recorded.chainAudit.records` in the foundation handler instead of the raw input.

**Positive regression scenario.** Complete a fertilize work order and assert `record_chain_audit({dutyId:'fertilize', status:'complete'})` persists `complete` and the response `status` is `complete`.

**Negative regression scenario.** Call `record_chain_audit` with `status:'complete'` and no work; assert the persisted row and the response both report `missing`, and `chainAuditReport.traceable` is false.

## F-04 — Medium — Unlisted treatment product accepts a zero withdrawal

**What is wrong (source-verified).** `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` returns `TREATMENT_OK` with `withdrawalTicks: requestedWithdrawalTicks ?? 48` for a product absent from `TREATMENT_PRODUCT_RULES`. `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` sets `labelWithdrawalTicks = 0` when `labelRule` is undefined and `withdrawalTicks = Math.max(requestedWithdrawal, precision.withdrawalTicks)`, so passing `withdrawalTicks: 0` records a treatment for an arbitrary product with no withdrawal.

**Exact fix.** In `assessTreatmentPrecision`, for an unlisted product either return `allowed: false` (`UNKNOWN_TREATMENT_PRODUCT`) or enforce a published floor (e.g. `Math.max(requestedWithdrawalTicks ?? 48, 48)`); in `treatLivestock` derive a nonzero minimum from the rule (or reject unlisted products).

**Positive regression scenario.** Call `manage_livestock action=treat` with an unlisted product and `withdrawalTicks: 0`; assert a non-zero withdrawal is recorded (or the call is rejected) and a subsequent product sale is blocked.

**Negative regression scenario.** Call treat with a listed product and `withdrawalTicks` below the label minimum; assert `WITHDRAWAL_TOO_SHORT` and no treatment is recorded.

## F-05 — Low — Duplicate treatment IDs on same herd/tick

**What is wrong (source-verified).** `src/farmbench/engine/livestock-health.ts#recordTreatment` builds `TRT-${groupId}-${startedTick}` with an optional `idSuffix` that `treatLivestock` and `registry-livestock-parasites` do not pass. Two treatments of different products on the same herd in the same tick produce one id; `treatmentPrecision` is filtered by `treatmentId` and overwritten, and `blockingTreatmentId` is ambiguous.

**Exact fix.** Derive a sequence/suffix from existing `herd.treatments` (e.g. pass a bounded id suffix from the handler based on existing ids) so treatment ids are unique per herd and tick.

**Positive regression scenario.** Treat one herd with two different products in one tick and assert two distinct treatment ids, two retained precision rows and both withdrawals represented.

**Negative regression scenario.** Reserve a treatment id and load state through `assertStateInvariants`; assert duplicate treatment ids are rejected rather than silently collapsing.

## F-06 — Medium — `get_residue_status` previews an aggregate withdrawal that differs from settlement

**What is wrong (source-verified).** `src/farmbench/tools/registry/quotes.ts#getResidueStatus` flattens `origin.herdId`/`sourceHerdId` across all matching lots and calls `residueTestAcrossLots` once with that aggregate; the sale path instead passes `withdrawalActiveForLot: (lot) => lotWithdrawalProbe(...)`. For a multi-herd product the preview can therefore report a failure or pass that settlement will not reproduce, contrary to its description ("using the same engine test as a sale").

**Exact fix.** Use `withdrawalActiveForLot` with `lotWithdrawalProbe` in `get_residue_status`, matching `sellLivestockProduct` and `livestockResidueTest`.

**Positive regression scenario.** Two lots from different herds (one treated, one clean): assert `get_residue_status` matches the per-lot result returned by the sale path for the clean lot.

**Negative regression scenario.** A single lot with an active withdrawal: assert both `get_residue_status` and `sell_product` reject for the same reason and fine.

## F-07 — Medium — Clean-herd milk blocked by species-wide withdrawal

**What is wrong (source-verified).** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` computes `withdrawalActive = welfareHerds.some(!checkLivestockSaleAllowed(...))` over every herd of the species and passes it into `milkAndBlock`, even after `livestockLotWithdrawalBlock` resolved the lot's own lineage. A treated unrelated dairy herd blocks a clean herd's milk lot (false `WITHDRAWAL_BLOCKED`).

**Exact fix.** Compute the milk withdrawal from the lot's `lotWithdrawalProbe` (or restrict to `lineageHerds`), as `lineageProducts` already does for residue.

**Positive regression scenario.** Two dairy herds, one treated: sell milk collected from the clean herd and assert `OK`; the treated herd's milk is still refused.

**Negative regression scenario.** The milk lot's own source herd is in withdrawal: assert `WITHDRAWAL_BLOCKED` and no cash/inventory movement.

## F-08 — Low — No enabling-tool hint on food-safety status rows

**What is wrong (source-verified).** `get_food_safety_status` returns herds/lots/apiary facts but no `enablingTool` field on any block, while other observation paths call `noticeEnablingTool` and validate the hint.

**Exact fix.** Add `enablingTool` to each lot/herd block (e.g. `manage_livestock action=treat`, `record_chain_audit`, `get_food_safety_status`, `clear_honey_residue`) and validate via `enabling-tool-integrity.ts#validateRegisteredToolReference`.

**Positive regression scenario.** A lot blocked by withdrawal reports a resolvable enabling tool that exists in `providerVisibleTools`.

**Negative regression scenario.** `enablingToolCoverageReport` over the status payload's hints returns empty `unresolved`.

## Resolved-since-audit checks

- **M-37-3** — re-verified: finished-good gates are consumed by all sale outlets (see [05-sale-gates.md](05-sale-gates.md)).
- **L-37-4** — re-verified: `get_food_safety_status` does not preview a seeded outcome; the separate `get_residue_status` is read-only.


## Implementation status (2026-12-31)

All findings below were re-verified against the current source and resolved. Verification commands are listed in [verification.md](verification.md#post-remediation-verification-2026-12-31).

### H-37-1 — High — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/value-added-processing.ts` (`finishedGoodSaleGate`, `processValueAddedBatch`, `sourceWithdrawalUntilTick`, `gradedLotSaleGate`), `src/farmbench/tools/livestock/registry-livestock.ts` (`collectLivestock`), `src/farmbench/tools/registry/w3-read-tools.ts` (`foodSafetyStatusTool`), `src/farmbench/tools/registry/quotes.ts` (`getResidueStatus`).
- **What changed:** source-herd resolution now uses `lotSourceHerdIds` (origin + sourceHerdId + processed-from chain) instead of `sourceHerdId` only; `collectLivestock` stamps `sourceHerdId: herdId` alongside `origin`; `processValueAddedBatch` stamps the resolved `sourceHerdId` on the finished lot. `sourceWithdrawalUntilTick` no longer falls back to every herd when a lineage exists (species fallback only when the raw lot is untraceable), and `finishedGoodSaleGate` unions the output-lot and source-lot lineage.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — H-37-1 positive (post-processing treatment yields `WITHDRAWAL_ACTIVE` from `finishedGoodSaleGate` and `sell_product`) and negative (unrelated herd treatment does not block; untraceable finished good returns `TRACEABILITY_INCOMPLETE`).
- **Intentional behavior change:** finished goods now inherit a resolvable source herd id at mint time and react to treatments started after processing.

### F-02 — Medium — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/food-safety.ts` (new `lotFoodSafetySaleBlock`), `src/farmbench/tools/registry/w3-read-tools.ts` (`foodSafetyStatusTool`).
- **What changed:** each lot row now computes `saleBlock` from `lotWithdrawalProbe` + `traceabilityComplete` through `lotFoodSafetySaleBlock`, covering both raw residue-tested and `processed_*` products, and carries an `enablingTool` hint.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — F-02 positive (treated source herd → `WITHDRAWAL_ACTIVE`) and negative (clean lot next to an unrelated treated herd → `null`; untraceable lot → `TRACEABILITY_INCOMPLETE`).
- **Intentional behavior change:** raw residue-tested lots no longer always report `saleBlock: null`; processed lots now report `WITHDRAWAL_ACTIVE` when the source herd is under withdrawal.

### F-03 — Medium — Implemented and verified (already resolved in current source)

- **Files/symbols verified:** `src/farmbench/engine/chain-audit.ts` (`dutyEvidenceFor`, `stateDerivedDutyEvidence`, `valueAddedProductionEvidence`), `src/farmbench/tools/registry/foundation.ts` (`invokeE2` `record_chain_audit` returns `storedRecord.status`).
- **What is in place:** state-derived evidence resolvers cover all 31 published lifecycle duties, so `record_chain_audit({dutyId:'fertilize', status:'complete'})` persists `complete` when fertilize work exists and `missing` when it does not; the response echoes the persisted status, not the caller claim.
- **Test evidence:** `tests/unit/engine/chain-audit-reachability.test.ts` — 11 tests pass, including "all 31 duties are missing without evidence", "record_chain_audit reports the stored status, not the caller claim", and clean-audit-credit reachability.
- **Intentional behavior change:** none beyond the state-derived evidence already present in source.

### F-04 — Medium — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/livestock-husbandry.ts` (`assessTreatmentPrecision`).
- **What changed:** an unlisted treatment product now enforces `max(48, calibratedWithdrawalTicksForRoute(route))` as a published minimum withdrawal, so `withdrawalTicks: 0` records a non-zero withdrawal rather than a zero one.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — F-04 positive (unlisted product with `withdrawalTicks: 0` records ≥48 ticks and blocks the subsequent egg sale) and negative (listed product below the label minimum returns `WITHDRAWAL_TOO_SHORT` with no mutation).
- **Intentional behavior change:** unlisted products can no longer carry a caller-chosen zero withdrawal.

### F-05 — Low — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/livestock-health.ts` (new `treatmentIdSuffix`), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`treatLivestock`), `src/farmbench/tools/livestock/registry-livestock-parasites.ts` (drench handler).
- **What changed:** both handlers derive a bounded suffix from the herd's existing treatment ids when the base `TRT-<group>-<tick>` id is taken, keeping ids, `treatmentPrecision` rows and `blockingTreatmentId` unambiguous.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — F-05 positive (two treatments in one tick keep distinct ids and two precision rows; invariants pass) and negative (`assertStateInvariants` rejects duplicate treatment ids).
- **Intentional behavior change:** repeated treatments on the same herd/tick now get unique `TRT-...-<n>` ids.

### F-06 — Medium — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/registry/quotes.ts` (`getResidueStatus`).
- **What changed:** the preview now passes `withdrawalActiveForLot` using `lotWithdrawalProbe`, matching the sale path; the aggregate species-wide boolean is only a fallback for lineage-less lots.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — F-06 positive (clean lot risk 0 beside a treated lot risk 65; only the treated lot fails) and negative (single withdrawn lot fails with the published 30,000c fine).
- **Intentional behavior change:** multi-herd residue previews now match per-lot settlement.

### F-07 — Medium — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sellLivestockProduct`).
- **What changed:** the milk withdrawal gate now checks `lineageHerds` (lineage-resolved herds) instead of every herd of the species.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — F-07 positive (clean-herd milk sells while a sibling dairy herd is treated) and negative (milk from the withdrawn herd is refused).
- **Intentional behavior change:** an unrelated treated dairy herd no longer blocks a clean herd's milk lot.

### F-08 — Low — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/registry/w3-read-tools.ts` (`foodSafetyStatusTool`).
- **What changed:** herd rows report `manage_livestock action=treat` / `get_herd_status`, lot rows report `get_food_safety_status`, a traceability remover, or `sell_product`, grain rows report `sell_product`, and the apiary block reports `clear_honey_residue` / `manage_bees`.
- **Test evidence:** `tests/unit/engine/v6-food-safety-traceability.test.ts` — F-08 asserts every emitted hint passes `validateRegisteredToolReference`.
- **Intentional behavior change:** status payload adds per-row `enablingTool` hints.
