# Verification - food safety residue lab

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/tools/registry/food-safety-residue-lab.ts`: `run_residue_test` (:55), `cancel_residue_test` (:259), `clear_honey_residue` (:308).
- `src/farmbench/engine/food-safety.ts`: `RESIDUE_TEST_FINE_CENTS = 30_000` (178), `RESIDUE_TEST_FEE_CENTS = 1_500` (186).
- Withdrawal windows and the sale gate are shared with the livestock health path (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` at livestock-health.ts:31, `livestockSaleGate`), the 18-28 d / 5-7 d / 72-96 h numbers live in `src/farmbench/engine/calibrated-livestock.ts:493-498`, and `get_food_safety_status` is listed in `lat.md/tool-catalog.md:57`.

## Not verified

- The exact residue-test outcome draw and the fine-posting path (constant verified, handler not traced).
- Any economic outcome (no probe).

## Enhancement pass

Re-verified: the tool registrations and line numbers, the fine and fee constants, the withdrawal windows and their consumers (`herdWithdrawalActive`, `matchingWithdrawalActive`, `lotWithdrawalProbe`, `residueTestAcrossLots`), `residueTestOutcome`, `withPersistedResidueResults`, `lotConsumptionBlock`, `apiarySaleBlocked`, the honey clearance path, `get_food_safety_status`/`get_residue_status`, and the fine-posting branch.
Could not re-verify: any runtime draw or economic outcome - no dispatcher probe was authorized, so runtime is not re-probed (a fixed run would be seed 42, `realism_v1`, "standard diversified farm", 365 days).
Queries used: grep `residueTestResult`, `withPersistedResidueResults`, `lotConsumptionBlock`, `residueTestAcrossLots`, `lotWithdrawalProbe`, `matchingWithdrawalActive`, `withdrawalTicksRemaining`, `withdrawalDays`, `milkDiscard`, `disposeRefusedLot`, `honeyTradeBlocked`, `RESIDUE_TEST_FINE_CENTS`; reads of food-safety.ts, food-safety-residue-lab.ts, registry-livestock-sales.ts (residue branch), markets.ts (product sale), quotes.ts and w3-read-tools.ts.
Evidence-class summary: all enhancement findings are **source-verified**; none is runtime-probed or committed-artifact.
Findings: NEW-01 (High) a failed result is permanent with no re-sample/disposal path; NEW-02 (Medium) caller `productId` overrides the lot product; NEW-03 (Low) `testKind` has no effect; NEW-04 (Medium) the fine is forgiven when cash is short and never accrued; NEW-05 (Low) `clear_honey_residue` names a function as `enablingTool`.
Cross-report note: NEW-04 is the same cash-capped-fine class recorded in `prompt_results/_synthesis/03-overlooked-issues.md` (section 2); the fix should use one shared `payOrAccrue` helper so it does not diverge from lease/insurance/compliance settlement.
