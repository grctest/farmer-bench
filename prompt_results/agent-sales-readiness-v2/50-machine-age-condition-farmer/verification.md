# Verification - 50 machine-age-condition farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Age: `machineAgeYears` (`src/farmbench/engine/machinery.ts:1922-1933`), `machineAgeYearsAt` (1941-1970), callers at `machinery.ts:629-630,1958,2065` and `src/farmbench/tools/registry/machinery.ts:834,1606`.
- Depreciation: `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`, hours scale (`machinery.ts:1898-1913,2055-2070`); `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts:127-150`).
- Condition basis: `assetFullConditionValueCents`, `fullConditionValueCents`, `resaleValueAtCondition`, `withRecomputedResale`, `realisticResaleValueCents` (`machinery.ts:525-640`); `USED_MACHINE_CONDITION` (692) consumed at `tools/registry/machinery.ts:1186-1210`.
- Repair: `repairMachine` (`machinery.ts:501-513`); shop path (`src/farmbench/engine/shop.ts`).
- NAV: `collectRawSums` (`src/farmbench/engine/scoring.ts:800-817`), basis labels (145), liquidation haircuts (1086).
- Validity: `evaluateValidityGates` (`src/farmbench/validity/gates.ts:439+`) - run-level V1-V13 gates, no machine-valuation gating.
- Sale: `sell_machine` (`src/farmbench/tools/registry/machinery.ts:1475-1625`).

## What was not verified

- No fixed-seed run, no dispatcher invocation, no cash/NAV measurement. **Runtime not re-probed.**
- The exact NAV delta of a repair is not measured.

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Age from hours has live callers | machinery.ts:629-630,1958,2065 | source-verified |
| Age depreciation reaches auction settlement | machinery.ts:2065-2070; machinery-auction.ts:196-330 | source-verified |
| Full-condition basis is stable across writes | machinery.ts:525-539,594-608 | source-verified |
| Repair writes condition + resale | machinery.ts:501-513 | source-verified |
| NAV reads stored resale, not sale quote | scoring.ts:814-817; machinery.ts:618-640 | source-verified |
| Validity gates do not gate machine valuation | validity/gates.ts:439+ | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
