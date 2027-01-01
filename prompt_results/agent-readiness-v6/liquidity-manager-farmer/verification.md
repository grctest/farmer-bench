# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

> Evidence provenance — audit date 2026-12-29. Runtime: **not re-probed** (no fixed-seed dispatcher probe authorised). Committed artifact referenced: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days (`docs/reference/scripted-year-baseline.json`).

## Method

- Read the required design docs (`lat.md/finance.md`, `finance-night.md`, `enterprise-economics.md`, `land-water.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`.
- Re-derived each prompt anchor against the current tree (file presence + symbol occurrence).
- Inspected the live registry exports by importing `exportToolSchemas`, `providerVisibleTools` and `availableToolsForState` on the opening `buildStartingState(catalog)` (read-only introspection; no dispatcher call, no state mutation).
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → finance-system night call → observation → ledger/NAV → invariants.
- Did **not** run `bun test`, the full check chain, or any live model provider.

## Source symbol anchors (51/51 resolved)

Every symbol named in the prompt resolves in its file (verified with `rg`):

- Registry: `financeToolEntries`, `financeCreditToolEntries`, `observabilityToolEntries`, `observeToolEntries`, `fallbackArgKeysFor`.
- Debt/servicing: `borrowOperatingLine`, `repayOperatingLine`, `issueTermLoan`, `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `syncDebt`.
- Credit authority: `creditDecision`, `creditProductAvailable`, `creditRateBps`, `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `applyOverdraftDistress`, `CALIBRATED_LENDERS`, `commercialDenialReason`, `emergencyMicroDistressReason`, `lenderStandingTermFactor`.
- Covenants/collateral: `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `eligibleCollateralCents`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `warehouseReceiptKey`.
- Night/report: `createFinanceSystem`, `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`, `upcomingObligationItems`, `buildCashFlowReport`.
- Ledger/NAV/terminal: `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `scoreFarmRun`, `bankruptcyReason`, `assertStateInvariants`.
- Dispatcher/schema: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`.

## Live registry introspection (read-only)

`exportToolSchemas()` returned 533 provider-visible schemas; all prompt tools are present exactly once and available from the opening state in the morning phase:

| Tool | phase | domain | action | available(morning) |
|---|---|---|---|---|
| `get_upcoming_obligations` | `*` | finance | `get_obligations` | true |
| `get_nav_breakdown` | `*` | observe | `get_nav_breakdown` | true |
| `get_financial_report` | `*` | observe | `get_financial_report` | true |
| `get_credit_status` | `*` | finance | `get_credit` | true |
| `get_lender_status` | `*` | finance | `get_lender` | true |
| `get_profit_levers` | `*` | finance | `get_profit_levers` | true |
| `project_cash_flow` | `*` | finance | `project_cash_flow` | true |
| `borrow_operating_line` | `M/A/E` | finance | `borrow` | true |
| `request_credit` | `M/A/E` | finance | `borrow_credit` | true |
| `request_emergency_micro` | `M/A/E` | finance | `borrow_emergency` | true |
| `repay_operating_line` | `M/A/E` | finance | `repay` | true |
| `refinance_loan` | `M/A/E` | finance | `refinance` | true |
| `file_lender_package` | `M/A/E` | finance | `file_lender_package` | true |
| `pledge_collateral` | `M/A/E` | finance | `pledge` | true |
| `release_lien` | `M/A/E` | finance | `release_lien` | true |
| `pay_off_lien` | `M/A/E` | finance | `pay_off_lien` | true |
| `get_insolvency_status` | `*` | finance | `get_insolvency_status` | true |

Schema spot-checks:
- `get_financial_report` provider properties include `days`, `from_day`, `to_day`, `category`, `monthly`.
- `get_credit_status` and `get_lender_status` expose `whatIf`, `rating`, `product`, and the lender what-if keys.
- `borrow_operating_line` exposes `amount`, `amountCents`, `consent`.
- `request_credit` exposes `product`, `amount`, `amountCents`, `collateralId`.
- `project_cash_flow` / `get_upcoming_obligations` expose `horizon_days` (canonical alias; `normalizeToolArgKeys` maps to `horizonDays`).
- `get_nav_breakdown` exposes `cursor`, `offset`, `limit`, `section`.

## lat.md references

All 12 docs cited by the prompt exist and are readable (`tool-catalog`, `tool-plumbing`, `tools`, `finance`, `finance-night`, `enterprise-economics`, `land-water`, `scoring`, `invariants`, `tool-domains`, `lat`, `provenance-integrity`). No docs were edited.

## Committed artifact check

`docs/reference/scripted-year-baseline.json`:
- driver `scripted_farm_year`, `days: 365`, `allFields: true`, `seeds: ['1','2','3']`, `scenarioSeed: '1'`, artifact `ruleset: 'standard'` (run provenance `rulesetId` is `realism_v1`).
- `attempts`: seeds 1/2/3 all `outcome: 'completed'`, `profitable: false` (seed 1 opening 35,110,638¢ → terminal 12,064,668¢).
- This is a generic scripted-year baseline; it is **not** the liquidity persona and is not evidence of persona profitability.

## What was not verified

- No fixed-seed 365-day dispatcher run was executed; no live model provider was called.
- No test files were run; existing unit tests were only read for intent when needed.
- Runtime success of the borrowing/servicing/covenant loop is therefore **not claimed**.

## Summary

- Source anchors: 51 / 51 resolved.
- Prompt tools exposed + available (morning, opening state): 17 / 17.
- Critical findings: 0. Medium findings: 5 (LM-01..LM-05). Low findings: 7 (LM-06..LM-12).
- Evidence classes: `source-verified` (all), `committed-artifact` (baseline), `historical` (carry-over only). No `runtime-probed`.


---

# Post-remediation verification (2026-12-31)

All commands run in `/workspace/farmer-bench` with `timeout 180`.

## New regression suite

- `bun test tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts`
  -> **17 pass, 0 fail** (64 expect calls). Covers LM-01..LM-12.
- Files the suite exercises: `tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts`.

## Focused supporting suites (stale-test updates + adjacent contracts)

- `bun test tests/unit/runner/finance-obligations-tools.test.ts tests/unit/final-finance-schema-deadlines.test.ts`
  -> 12 pass, 2 fail. The two failures are pre-existing missing
  `plan-prompt/*.md` fixture files (`ENOENT`), unrelated to finance code; the
  updated `loan_due` expectation and `project_cash_flow`/observation critical
  tests pass.
- `bun test tests/unit/engine/covenant-marker-cure.test.ts tests/unit/entity-readiness/contractors-farm-lender.test.ts`
  -> **38 pass, 0 fail**.
- `bun test tests/credit-authority.test.ts tests/unit/agent-readiness-v6-lender-covenant-collateral-farmer.test.ts`
  -> **30 pass, 0 fail**.
- `bun test tests/unit/w2-finance.test.ts tests/unit/backlog-agent2.test.ts`
  -> 30 pass, 1 fail. Failure is pre-existing `LE-03` (oversized equipment loan
  returns `INSUFFICIENT_FUNDS` for the 20% down payment; unrelated to these edits).

## Formatting / lint

- `bunx biome check src/farmbench/tools/registry/finance.ts src/farmbench/engine/observe-views.ts src/farmbench/tools/registry/structures.ts src/farmbench/tools/registry/finance-credit.ts tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts tests/unit/runner/finance-obligations-tools.test.ts tests/unit/final-finance-schema-deadlines.test.ts tests/unit/entity-readiness/contractors-farm-lender.test.ts tests/unit/engine/covenant-marker-cure.test.ts`
  -> **0 errors** (13 pre-existing warnings + 1 info).

## Design-doc check

- `bun run lat check` -> exit 1 with **279 pre-existing repository errors**
  (broken `@lat` links, long leading paragraphs). No error was introduced by the
  `lat.md/finance.md` edits; the edited sections did not appear in the failure
  list.

## Files changed in this remediation

- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/finance-credit.ts`
- `src/farmbench/tools/registry/structures.ts`
- `src/farmbench/engine/observe-views.ts`
- `lat.md/finance.md`
- `tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts` (new)
- `tests/unit/runner/finance-obligations-tools.test.ts` (stale fixture alignment)
- `tests/unit/final-finance-schema-deadlines.test.ts` (stale `loan_due` expectation)
- `tests/unit/entity-readiness/contractors-farm-lender.test.ts` (year-stamped consent key)
- `tests/unit/engine/covenant-marker-cure.test.ts` (year-stamped consent key)

## Remaining limits

- No full-suite, whole-repo typecheck, build, benchmark, or golden regeneration
  was run per instructions.
- No fixed-seed 365-day public-dispatcher probe was run for this persona, so
  persona-level economic viability remains unestablished.
