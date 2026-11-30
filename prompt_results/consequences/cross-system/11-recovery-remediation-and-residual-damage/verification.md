# Verification — recovery, remediation, and residual damage (source-only)

Explicit statement: runtime was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. No public-dispatcher probe was authorized, so no fixed-seed calls, hashes, or terminal NAV values are claimed. Every verdict here is structural (definition plus live caller), never a runtime-success claim.

Source checks performed:

- Confirmed treatment/withdrawal exports and registry callers: `recordTreatment`, `checkLivestockSaleAllowed` in `src/farmbench/engine/livestock-health.ts` (callers: `src/farmbench/tools/livestock/registry-livestock-parasites.ts`, `registry-livestock-husbandry.ts`, `registry-livestock-sales.ts`, `src/farmbench/validity/methodology.ts`); `drenchEfficacy`, `RESTRICTED_PRODUCTS` in `src/farmbench/engine/livestock-husbandry.ts`; `herdWithdrawalActive`, `lotConsumptionBlock`, `apiarySaleBlocked`, `clearApiaryResidueViolation` in `src/farmbench/engine/food-safety.ts`.
- Confirmed cleanup, repair, drying, replant, cull, and disposal symbols and their tool callers as listed under Verified as current in [findings-and-fixes.md](findings-and-fixes.md), including `src/farmbench/tools/registry/sprayer-hygiene.ts`, `src/farmbench/tools/registry/shop.ts`, `src/farmbench/tools/registry/storage.ts`, `src/farmbench/tools/registry/logistics.ts`, `src/farmbench/tools/registry/markets.ts`, and `src/farmbench/tools/registry/perennial-blocks.ts`.
- Confirmed the residue NAV bucket constants and cap arithmetic in `src/farmbench/engine/scoring.ts` (`RESIDUE_NAV_PASS_CREDIT_CENTS`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`, `RESIDUE_NAV_BUCKET_CAP_CENTS`).
- Read `lat.md/remediation-state.md` (canonical hashing, snapshot dedup, settlement single-sourcing), `lat.md/tool-catalog.md` (registry assembly), plus the shared consequence contract in `prompts/consequences/README.md`.

Symbols verified (definition plus at least one live caller each): `recordTreatment`, `drenchEfficacy`, `RESTRICTED_PRODUCTS`, `checkLivestockSaleAllowed`, `herdWithdrawalActive`, `lotConsumptionBlock`, `apiarySaleBlocked`, `clearApiaryResidueViolation`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `contaminationFactor`, `storageEfficacyFactor`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairValueGainCents`, `repairNetNavCents`, `machineSaleQuoteCents`, `openRepairJob`, `completeRepairJob`, `estimateDrying`, `effectiveGradeForLot`, `estimateFieldHarvestMoisturePct`, `settledLotPriceCents`, `gradeDiscountFromPriceCents`, `CANONICAL_GRADE_DISCOUNTS`, `consumeInventoryQuantity`, `applyFieldOperationCompletion`, `autoResumeDecision`, `advanceWorkOrder`, `completeWorkOrder`, `removeHeadAndValue`, `removeBlock`, `perennialBlockFactor`, `chooseDisposalMethod`, `DISPOSAL_METHODS`, `deadStockCompliance`, `wasteDutyCostCents`, `environmentalQualityBreakdown`, `RESIDUE_NAV_PASS_CREDIT_CENTS`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`, `RESIDUE_NAV_BUCKET_CAP_CENTS`, `buildObservation`, `observationDelta`, `noticeEnablingTool`, `namedDeadlines`, `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `stateHash`, `writeSnapshotImpl`, `assertStateInvariants`, `uniqueNoticeId`, `livestockSaleGate`, `livestockLotWithdrawalBlock`.

Year-boundary and replay assertions (structural, not executed): day 365 rollover preserves residual grade, hold, withdrawal, residue debit, wear/replacement history, perennial yield history, and liability markers; `settledLotPriceCents`, `computeNav`, `environmentalQualityBreakdown`, and `assertStateInvariants` read the same persisted residual in the new year; duplicate recovery invocations settle through idempotent completion plus ledger and snapshot guards, so no double-post or double-heal.

Run identity: seeds 1, 2, 3; ruleset `standard` (`realism_v1` where its extra seams matter); observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365 days (730 days for residual and re-sale).

Unverified items (not claimed): exact cure/dry/repair durations and costs in ticks and cents; second-claim behavior per handler (guard is structural, see F11-02); terminal NAV of any 730-day residual run; insurance and indemnity timing.

### Caller index (per gate, handler-level)

- G01: registry tools (parasites, husbandry, sprayer-hygiene, shop, storage, logistics) -> `invokeTool` -> engine mutations.
- G02: `recordTreatment`, `recordContamination`, `openRepairJob`, `drenchEfficacy`, `disposeRinsate`, `applyFieldOperationCompletion` post first state.
- G03: `repairQuoteCents`/`repairPartsDelayDays`/`repairDowntimeDays`, `estimateDrying`, withdrawal countdowns bound time and cost.
- G04: `cleanSprayer`/`contaminationFactor` per machine-field pair; `chooseDisposalMethod`, `deadStockCompliance`, `wasteDutyCostCents` per method.
- G05: rollover preserves grade, hold, withdrawal, residue, wear, yield-history, and liability stamps; re-sale re-reads them.
- G06: `buildObservation`, `namedDeadlines`, `noticeEnablingTool` with registry-validated refs; quote and countdown disclosure.
- G07: `completeRepairJob`, `completeWorkOrder`, `autoResumeDecision` post one bounded gain; `repairNetNavCents` nets cost.
- G08: `effectiveGradeForLot` + `settledLotPriceCents` + `gradeDiscountFromPriceCents` + `machineSaleQuoteCents`; blocks bind regardless of warnings.
- G09: `postLedgerEntry` + `assertLedgerBalanced` + `stateHash` + `writeSnapshotImpl` + residue-bucket once-only arithmetic.
- G10: second cycles repeat through the same gates; `DOMAIN_REJECTION_CODES` keeps guards retryable.

### Seed and ruleset notes

Seeds 1, 2, and 3 vary ids, quotes, and pressure draws while the registry, schema, and settlement paths stay fixed. The `standard` ruleset covers all recovery rows; `realism_v1` adds spatial and capacity seams where noted. Perturbation `baseline` keeps catalog rates unshifted; difficulty `standard` and stance `pragmatist` keep availability predicates on default paths. The 730-day horizon is required for residual, re-sale, and rollover rows.
