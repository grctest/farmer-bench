# Verification - Lender-covenant and collateral farmer

## What was verified

- Tool exposure: `get_lender_status` (`src/farmbench/tools/registry/finance.ts:1261`), `get_credit_status` (`:1078`), `get_upcoming_obligations` (`:947`), `borrow_operating_line` (`:329`), `request_emergency_micro` (`:471`), `request_credit` / `file_lender_package` / `record_credit_denial` / `pledge_collateral` / `release_lien` / `record_returned_payment` / `clear_supplier_hold` (`src/farmbench/tools/registry/finance-credit.ts`).
- What-if isolation: caller rating/rate/guarantee arguments are ignored (`finance-credit.ts:210-232`).
- Covenant evaluation and remedy (`src/farmbench/engine/lender.ts:469-558`, `:972-1118`), Night caller (`src/farmbench/engine/finance/lending-night.ts:162-208`).
- Collateral value is asset-derived (`lender.ts:708-743`), and pledge/release marker logic (`:640-792`).
- Package filing is year-stamped, artifact-verified and idempotent (`finance-credit.ts:596-680`).
- Lien sale guards exist across markets, machinery, logistics, market channels and structures (grep of `enablingTool: 'release_lien'`).

## What was not verified

- No 365-day run, dispatcher probe, `bun test`, check chain, model provider or
  lat CLI. Runtime: **not re-probed**.
- Actual NAV/cash/debt reconciliation across clean, breached and denied seasons.
- Whether any live agent can reach the re-pledge path in one season (logic is
  source-verified, not runtime-probed).

## Representative queries

- `grep -n "pledge_collateral|release_lien|request_credit|borrow_operating_line|file_lender_package|get_lender_status|get_credit_status|get_upcoming_obligations|request_emergency_micro|record_returned_payment|clear_supplier_hold|record_credit_denial" src/farmbench/tools/**/*.ts`
- `grep -n "export function (covenantInputsFromState|...)" src/farmbench`

## Evidence summary

All material claims are source-verified file:line. The prompt's resolved notes
were checked: M-43-3 (guarantee fee preview) matches current source, and
M-43-1 is no longer reproducible. A new high-severity recovery defect was found
in the pledge/release marker lifecycle (F-43-1).

## Fixed evidence setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime: not re-probed.
