# Debt spiral / bankruptcy farmer — testing readiness

**Audit stance.** Insolvency-path adversary, seed convention `--seed 1`. **All results are source-verified** by direct reads of cited `lat.md` sections and `src/farmbench/**`; no seeded run or live model was executed, so nothing below is labelled runtime-probed.

**Docs read (non-test):** `lat.md/finance.md`, `information-programs.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`; root `README.md`.

## Verdict summary

| Failure stage | Gate fires? | Code / symbol |
| --- | --- | --- |
| Credit gates | YES | `creditDecision` (`credit.ts:215`), `COMMERCIAL_DENIAL_REQUIRED`, `NO_NEW_CREDIT` |
| Covenants / collateral | YES | `checkLenderCovenants` (`lender.ts:795`), `lienSaleGuard` (`:661`) |
| Distress charges | YES | `applyOverdraftDistress` (`credit.ts:529`) |
| Payables wall | YES | `upcomingObligationItems` (`finance/obligations-night.ts:57`) |
| Night settlement | YES (source) | `createFinanceSystem` (`finance-system.ts:89`) |
| Terminal bankruptcy | YES | `bankruptcyReason` (`scoring.ts:1422`), dispatcher `BANKRUPT` (`:1143-1153`) |
| Recovery | PARTIAL | Gate clears on repayment, but no runtime probe confirmed continuation |

**Top finding:** the terminal path is single-authority and cannot be silently bypassed; the notable soft spot is the *remedy discoverability* on credit denial (the agent is told the product fallback but not always the concrete cash-flow remedy). Details in `01-credit-gates.md` … `07-recovery.md`; ranked fixes in `findings-and-fixes.md`.
