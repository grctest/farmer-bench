# Findings and fixes — debt spiral / bankruptcy farmer

Ranked by severity. All findings are **source-verified**; no seeded run or live model was executed. No fix was applied.

## F-1 — MEDIUM — counter-based bankruptcy reasons have no visible recovery decay

- `src/farmbench/engine/scoring.ts:1429` uses `insolventDays >= 3`; `:1435` uses `negativeCashDays >= 5`. Precondition-based `applyOverdraftDistress` (`credit.ts:529-543`) and covenant clearing (`lender.ts:811-821`) have explicit repair paths, but no cited source decrements these counters after the condition clears.
- Effect: an agent that repays may remain terminal. Because `bankruptcyReason` is consulted by dispatcher (`dispatcher.ts:1143`), scoring (`scoring.ts:976`) and snapshots alike, the terminal state is consistent — but recovery may be impossible where the docs imply it is possible.
- Fix: implement and export an explicit recovery/decay path in `finance.ts` Night settlement that resets `insolventDays`/`negativeCashDays` after a solvent day, with a test that (a) three insolvent days produce `bankrupt`, (b) repayment plus one solvent day clears the terminal flag. If the design intends terminality to be irreversible, document that instead and update `lat.md/finance.md#Obligations, tax, and bankruptcy`.

## F-2 — LOW — credit denial names the fallback product but not the cash-flow remedy

- `credit.ts:231-250` returns `product: 'government_guaranteed'` and a reason; `lat.md/finance.md#Credit and debt` documents the filed cash-flow projection prerequisite, but the rejection data at `:236-248` does not name `project_cash_flow` as an enabling tool (compare `dispatcher.ts:1008` `enablingTool: 'advance_one_day'`).
- Fix: add `enablingTool: 'project_cash_flow'` (and the farm-plan tool name where applicable) to the government-direct rejection data; assert the field in a test.

## F-3 — LOW — `upcomingObligationItems` and `createFinanceSystem` ownership differs from prompt wording

- Prompt lists `upcomingObligationItems` under `finance/obligations-night.ts` (correct, `:57`) and `createFinanceSystem` under `finance-system.ts` (correct, `:89`); no drift. This item records that the *prompt* also lists the whole `finance/` directory generically — no single missing symbol was found. No action required.

## F-4 — INFO — no runtime confirmation of Night settlement order or recovery

- No `bun` binary on PATH and no live-model authorisation; no seeded run was executed. `lat check` was attempted and failed on broken `@lat.md/core` / `@lat.md/stemmer` module resolution.
- Fix: repair the toolchain, then run a seeded insolvency scenario and verify penalty posting count, terminal reason and post-repayment continuation.
