# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified for entry points; committed-artifact for pricing.
- Paid recovery across the boundary: deep tillage ripping (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, depth-scaled relief), pruning (`src/farmbench/engine/perennial-blocks.ts#pruneBlock`), treatment (`src/farmbench/engine/livestock-health.ts#recordTreatment`), loan repayment (`src/farmbench/engine/finance.ts#repayOperatingLine`), cover-crop termination credits (`src/farmbench/engine/soil.ts`), disposal.
- Once-only: `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `FieldState.serviceCreditPostedYearIndex`; repair keys.
- History retained: yield history on perennial blocks, field history four seasons, lower condition after repair.
