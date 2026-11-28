# Debt spiral / bankruptcy farmer — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked.

**Evidence legend:** `S` = source-verified (direct read of current `lat.md`/`src/farmbench/**`); `R` = runtime-probed (Node 26 native TS stripping); `A` = committed-artifact. Current line numbers used.

**Docs read (non-test):** `lat.md/finance.md`, `information-programs.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Failure stage | Gate fires? | Code / symbol |
| --- | --- | --- |
| Credit gates | YES — with remedy disclosure gap | `credit.ts#creditDecision:215` `S` |
| Covenants / collateral | YES | `lender.ts#checkLenderCovenants`, `#lienSaleGuard` `S` |
| Distress charges | YES | `credit.ts#applyOverdraftDistress`, `emergencyMicroLoanInterestCents`, cap `S` |
| Payables wall | YES | `finance/obligations-night.ts#upcomingObligationItems`, `registry/finance.ts#project_cash_flow` `S` |
| Night settlement | YES (source) | `finance-system.ts#createFinanceSystem`, `finance/lending-night.ts:147-192` `S` |
| Terminal bankruptcy | YES — thresholds runtime-confirmed | `scoring.ts#bankruptcyReason:1422`; dispatcher `:1146-1154` `S`,`R` |
| Recovery | YES — counter decay present | `finance/lending-night.ts:174-185` `S` |

**Top finding:** the terminal path is single-authority (`bankruptcyReason`) and cannot be silently bypassed. The notable open soft spot is remedy discoverability on credit denial. The prior "no counter decay / recovery impossible" finding is **now fixed**. Stage evidence in `01-…07-…`; ranked fixes in `findings-and-fixes.md`.
