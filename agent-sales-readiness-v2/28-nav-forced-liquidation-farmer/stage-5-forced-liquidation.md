# Stage 5 — Forced liquidation

`FORCED_LIQUIDATION_HAIRCUTS` is genuinely live and versioned, and `forcedLiquidationNav` uses the same fold as `computeNav`. But the terminal payout machinery that would turn a forced basis into cash is still unpublished-only: `terminalNavAssessment`, `terminalSettlementPayout` and `terminalLiquidationBeatsHolding` have no production caller, so haircuts change a reported number, not a ledger posting.

## What works

- `forcedLiquidationNav` (`scoring.ts:699-705`) → `forcedLiquidationBreakdown` (`:757-762`) → `navCore(state, FORCED_LIQUIDATION_HAIRCUTS)` (`:533-538`); the haircut table (`:562-584`) is in `SCORING_POLICY_HASH` (`:623-633`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- `scoreFarmRun` forces the forced basis for any non-`completed` outcome (`:726-743`) and always returns both bases (`:750-751`), so bankrupt/interrupted runs cannot silently use the holding mark.
- `terminalSettlementPayout` (`:1053-1110`) is a complete analytic path: forced breakdown less deferred-sale clawback and accrued liabilities, gated by `liquidationWindowOpen`, with `insolvencyRecovery` priority and a bounded payout. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]

## What is broken or missing for an AI agent

- **No production caller** for `terminalSettlementPayout`/`terminalLiquidationBeatsHolding` in `src/` outside scoring's own `terminalNavAssessment` calls at `:1059,1124`; references are public re-exports and tests. No `payoutCents` is ever posted to the ledger. (F-02)
- `terminalNavAssessment` itself (`:1009-1031`) is only called from those two dead helpers, so its helpers `deferredSaleClawbackCents`, `accruedLiabilitiesCents` and `liquidationWindowOpen` are similarly unwired.
- Growing crops are haircut twice on the forced basis (0.85 in `crop-valuation.ts:60` and 0.85 in `scoring.ts:569`), so the reported liquidation value understates the published table by an extra ~15%. (F-04)
- Par buckets (`receivables`, `prepaid`, `coop`, `landEnterprise`, `leaseRent`; `scoring.ts:571-573,580-583`) carry value into forced NAV with no liquidation cash path shown. (F-03)

## How to fix

1. Call `terminalSettlementPayout` from the terminal run path (`season/attempt.ts`/`persistence/run-store.ts`) and post `payoutCents` to the ledger.
2. Remove the duplicate growing-crop haircut so one table owns liquidation discounting.
3. Mark par-only buckets as `unrealizableBookOnly` or wire explicit realization paths, and surface the liquidation window in the observation.

## Evidence

`scoring.ts:533-546,549-552,562-610,623-633,699-705,718-754,757-762,1009-1134`; `crop-valuation.ts:18,56-61`; `src/farmbench/validity/exploits.ts` (uses literal-object exploit calc, not live state). Probe unavailable (EIO).
