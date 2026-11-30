# Findings and fixes

Fresh source-only analysis of paid recovery with residual damage. Prior reports treated as historical leads.

## 11-F1 — Missed replant window leaves no explicit persisted debit stamp

Severity: Medium

Exact file/symbol: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`

Caller chain and gap: Replant restores a stand under planting-day fitness via finalPlantingCoverage, and the lost agronomic window shows up implicitly in lower yield, but no explicit missed-window liability marker was verified on the field or order. The window loss is therefore real in effect yet invisible as a persisted debit the agent can observe and price.

Ledger/NAV effect: Yield loss still settles, but there is no first-class stamp for audit, insurance, or NAV-breakdown attribution of the lost window.

Fix: Persist a replant-window-missed marker (field id, crop year, fitness at replant) on the field history when replant occurs past the fitness threshold, and surface it in observation and settlement breakdowns.

Positive regression: Replant within the window; no marker is written and yield follows the fitness curve.

Negative regression: Replant after the window closes; the marker is written, yield is docked, and resale plus NAV reflect the scar.

## 11-F2 — Storage efficacy helper has no independently verified settlement caller

Severity: Low

Exact file/symbol: `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`

Caller chain and gap: cleanSprayer, disposeRinsate, recordContamination, and contaminationFactor all have live registry and settlement callers, but storageEfficacyFactor's role in a posting path was not re-verified this pass; it reads as an advisory efficacy input rather than a settled recovery factor.

Ledger/NAV effect: No mis-settlement attributed; risk is an advisory number mistaken for settled recovery.

Fix: Wire storageEfficacyFactor into a named settlement caller or document it as advisory-only beside the efficacy it informs.

Positive regression: Clean with stocked storage; contamination factor moves exactly as the settled path computes.

Negative regression: Attempt to settle recovery from the efficacy helper alone; no ledger mutation occurs.

## Resolved since prior audit

### F11-02 (prior) Per-recovery retry guards are structural, not symbolized — resolved

Resolved as far as exactly-once coverage allows. Custom-work recovery is keyed by src/farmbench/engine/finance.ts#customWorkCompletionKey with src/farmbench/engine/finance.ts#isCustomWorkSettled blocking replays, and indemnity re-claims are keyed by src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey. The residual dual-hook repair gap is re-scoped under 09-F1 rather than claimed here.

### Residual NAV cap — resolved

Resolved. src/farmbench/engine/scoring.ts#environmentalQualityBreakdown applies RESIDUE_NAV_PASS_CREDIT_CENTS, RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS, and RESIDUE_NAV_BUCKET_CAP_CENTS so a failed test writes value down and a passed test cannot mint uncapped credit; reputation terms settle once via applyReputationTermsToSettlement.

### Withdrawal and consumption blocks — resolved

Resolved. checkLivestockSaleAllowed plus herdWithdrawalActive and lotConsumptionBlock keep treated and held output out of premium outlets until the countdown clears, with history retained.

## Verified as current (not findings)

- Treatment course with withdrawal — `src/farmbench/engine/livestock-health.ts#recordTreatment`

- Sale blocked during withdrawal — `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`

- Sprayer cleanup with rinsate record — `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`

- Contamination debit per field — `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`

- Bounded repair with residual loss — `src/farmbench/engine/machinery.ts#repairMachine`

- Drying estimate and post-dry grade — `src/farmbench/engine/drying.ts#effectiveGradeForLot`

- Settled price from persisted grade — `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

- Head and block removal without mint — `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`

- Disposal methods with duty cost — `src/farmbench/engine/waste-system.ts#wasteDutyCostCents`

- Exactly-once custom-work key — `src/farmbench/engine/finance.ts#isCustomWorkSettled`
