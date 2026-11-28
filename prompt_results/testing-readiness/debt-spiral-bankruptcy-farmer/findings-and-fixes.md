# Findings and fixes — debt spiral / bankruptcy farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md/golden change applied by this audit.

## Open findings

### F-1 — LOW — credit denial names the fallback product but not the cash-flow remedy (`S`)

`credit.ts:231-260` returns `product:'government_guaranteed'` with `COMMERCIAL_DENIAL_REQUIRED` / `NO_COMMERCIAL_DENIAL` / `FILING_REQUIRED`, but the rejection data does not name `project_cash_flow` (or the farm-plan tool) as the enabling step — unlike `dispatcher.ts:1011` (`enablingTool:'advance_one_day'`) or `dispatcher.ts:1178` (`enablingTool:'hire_worker'`). `lat.md/finance.md#Credit and debt` documents the projection prerequisite, so the agent must infer the tool.
**Fix:** add `enablingTool:'project_cash_flow'` (and the farm-plan tool name where applicable) to the government-direct rejection objects in `credit.ts:231-260`; assert the field in a test.

### F-2 — INFO — no seeded Night / recovery runtime confirmation (`S`)

Night settlement order and post-repayment continuation were verified in source (`lending-night.ts:147-192`) but a full seeded insolvency run was not executed (no `bun`, no model provider authorisation).
**Fix:** run a seeded insolvency scenario; assert one penalty posting per Night pass, the terminal reason, and that repayment plus one solvent Night clears the flag and allows continued dispatch.

## Now-fixed (prior findings resolved in current source)

- **Counter-based bankruptcy reasons now have visible recovery decay** — `finance/lending-night.ts:174-185` resets `negativeCashDays` and `insolventDays` to 0 whenever the condition clears (prior F-1 resolved).
- **`upcomingObligationItems` / `createFinanceSystem` ownership** — both present in their cited files (`finance/obligations-night.ts`, `finance-system.ts`); no drift (prior F-3 closed).
- **`lat check` runnable** — passes via `node node_modules/lat.md/dist/src/cli/index.js check` (`R`).

## Verification limits

Bankruptcy thresholds were runtime-probed (`R`); credit/covenant/FSA/settlement claims are `S`/`A`. No full seeded run was executed.
