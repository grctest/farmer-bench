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

## Enhancement pass

Re-verified against current source (no runtime, no lat CLI):

- F-43-1 confirmed: pledge marker survives release (`lender.ts:640-651`, `:767-783`), released ids are skipped by `deriveCollateralFunds` (`:756-762`) and by `pledgedCollateralValueCents` (`credit.ts:841-857`), and `borrow_operating_line` sizes headroom from `deriveCollateralFunds` (`finance.ts:366-369`).
- F-43-2 confirmed: `recordPendingPledge` appends unconditionally (`lender.ts:654-666`); `pendingPledgeFor` returns the first match (`:669-681`).
- F-43-3 confirmed with a scope correction: `line_frozen` has a single writer (`lender.ts:1146`) and no clearer; the only caller (`lending-night.ts:179`) runs once on day 275, so duplicate markers are not reachable today.
- F-43-4 confirmed: `navCents <= 0` forces `POSITIVE_INFINITY` even with zero debt (`lender.ts:476-479`).
- F-43-5 confirmed: livestock (`lender.ts:254-259`) and insured growing crops (`:278-297`) already feed the advance (`:313-335`).
- Stage-document correction: `stage-4-review-windows.md` attributed the frozen-line gap to F-43-4; corrected to F-43-3.
- Re-confirmed supporting symbols: `lenderPackageStatus` (`lender.ts:109`), `operatingLineRollover` (`:881`), `covenantInputsFromState` (`:928`), `guaranteePricingCents` (`:1206`), `applyRatingEvent` (`credit.ts:478`), `applyOverdraftDistress` (`:579`), `commercialDenialOnRecord` (`:786`).
- Could not re-verify: any 365-day clean/breached/denied reconciliation, runtime reachability of the re-pledge path (no dispatcher probe).
- Queries used: reads of `engine/lender.ts`, `tools/registry/finance-credit.ts`, `tools/registry/finance.ts`, `engine/credit.ts`; greps for `line_frozen`, `pledgedCollateralHeadroomCents|pledgedCollateralValueCents`, `LIEN_RELEASE_PREFIX|CREDIT_LIEN_RELEASE_PREFIX|LIEN_PAYOFF_PREFIX`, `export function (lenderPackageStatus|operatingLineRollover|guaranteePricingCents|covenantInputsFromState|commercialDenialOnRecord|applyOverdraftDistress|applyRatingEvent)`.
- Evidence-class summary: all enhancement claims are **source-verified** (file:line); none are runtime-probed or committed-artifact.
