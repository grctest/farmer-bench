# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. **No runtime
dispatcher probe was executed**; the evidence class for every claim is
`source-verified` unless labelled otherwise. No `bun test`, full check chain, or live
model provider was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench/` |
|---|---|---|---|---|
| `src/farmbench/engine/finance.ts#issueTermLoan` | yes | yes | yes | 9 |
| `src/farmbench/engine/finance.ts#accrueTermLoanInterest` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance.ts#serviceDueTermLoans` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance.ts#repayTermLoan` | yes | yes | yes | 5 |
| `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance.ts#termLoanDefaultSettled` | yes | yes | no (module-private) | 4 |
| `src/farmbench/engine/credit.ts#creditDecision` | yes | yes | yes | 13 |
| `src/farmbench/engine/credit.ts#creditProductAvailable` | yes | yes | yes | 11 |
| `src/farmbench/engine/credit.ts#creditRateBps` | yes | yes | yes | 14 |
| `src/farmbench/engine/credit.ts#creditRatePct` | yes | yes | yes | 5 |
| `src/farmbench/engine/credit.ts#creditRateSpreadPct` | yes | yes | yes | 7 |
| `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT` | yes | yes | yes | 18 |
| `src/farmbench/engine/credit.ts#CREDIT_PRODUCTS` | yes | yes | yes | 8 |
| `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS` | yes | yes | yes | 9 |
| `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_CAPS_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/credit.ts#CREDIT_RATE_TENOR_ARG_KEYS` | yes | yes | yes | 7 |
| `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement` | yes | yes | yes | 5 |
| `src/farmbench/engine/credit.ts#creditRatingFromApplications` | yes | yes | yes | 22 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | 8 |
| `src/farmbench/engine/lender.ts#LENDER_COVENANTS` | yes | yes | yes | 5 |
| `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS` | yes | yes | yes | 12 |
| `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY` | yes | yes | yes | 17 |
| `src/farmbench/engine/lender.ts#CURE_WINDOW_DAYS` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#checkLenderCovenants` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#covenantInputsFromState` | yes | yes | yes | 5 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/lender.ts#lienSaleStatusForLot` | yes | yes | yes | 17 |
| `src/farmbench/engine/lender.ts#guaranteePricingCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 149 |
| `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY` | yes | yes | yes | 9 |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `src/farmbench/engine/reputation.ts#reputationServiceFeeMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` | yes | yes | yes | 17 |
| `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` | yes | yes | yes | 14 |
| `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | yes | yes | yes | 6 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 24 |
| `src/farmbench/engine/observe.ts#lenderObservation` | yes | yes | no (module-private) | 2 |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/finance.ts`
- `src/farmbench/engine/credit.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/finance-state.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/finance-credit.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`

## lat.md references

`lat.md/finance.md`, `finance-night.md`, `information-programs.md`,
`events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`,
`scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`,
`tool-plumbing.md`, `simulation.md`, `state-model.md`, `error-model.md`,
`architecture.md`, and root `README.md` / `CHANGELOG.md` exist and were read for this
audit; no unresolved path was found. Per the prompt, `plans/`, `deferred/`,
`lat.md/tests/**` and `lat.md/.cache/**` were not used to establish current status.

## Registration / exposure checks (static)

- `TOOL_REGISTRY` contains exactly one entry each for `request_credit`,
  `repay_term_loan`, `refinance_loan`, `get_credit_status`, `get_lender_status`,
  `get_finance`, `get_upcoming_obligations`, `project_cash_flow`, `file_lender_package`,
  `release_lien`, `pay_off_lien`, `record_collateral_pledge`, `record_lien_release`.
- None is marked `placeholder`; none carries an `available` state predicate.
- Writes declare phase `M/A/E`; the status/obligation reads declare `*`.
- `request_credit` schema admits `product`, `amountCents`/`amount`, `supplierId`,
  `collateralId` and the ignored rate/document keys (input-schema fallback + generated
  schema); `repay_term_loan` admits `loanId`/`loan_id`, `amountCents`/`amount`;
  `refinance_loan` admits `loanId`/`loan_id`.

## Pure source arithmetic (no runtime)

- Daily term interest: `round(balance × bps / (10 000 × 365))`. At 80,000,000¢ and
  1,200 bps this is 26,301¢/night; 365 nights ≈ 9,599,865¢.
- Standing factor: `2 − round(0.9 + score/500, 3)`; neutral 50 → 1.000, 0 → 1.1,
  100 → 0.9, so a 1,200 bps loan is charged 1,320 bps at score 0 and 1,080 bps at 100.
- Horizon: all `CREDIT_PRODUCT_TERM_DAYS` except `supplier_credit` (90) exceed 365 days,
  so no maturity — and therefore no default path — is reached within one year.
- Terminal payout: `liquidation.total` already deducts `sum(balanceCents)`, which
  includes capitalized interest; subtracting another `balance × bps / 10 000` (`TL-13`)
  is a mathematically visible over-deduction.

## Prior-item rechecks

| Prior ID | Status |
|---|---|
| TL-01 | resolved — `get_credit_status`/`get_lender_status` gate caller flags under `whatIf`, echo `ignoredArgs` |
| TL-02 | resolved — `lenderStandingTermFactor` applied in `issueTermLoan` (and the line rate) |
| TL-03 | resolved — invalid amount refused at the validation boundary / handler |
| TL-04 | resolved — `LEAD_TIME_EXCEEDS_HORIZON` returns before any guarantee fee |
| TL-05 | open — no entity-specific seed-1 interest evidence artifact |
| TL-06 | resolved — `refinance_loan` refuses with `ALREADY_REFINANCED` and `-refi-` duplicate-id guard |

## What was NOT verified

- No `bun test`, no full check chain, no live model provider.
- No fixed-seed public-dispatcher probe (not authorized); therefore no claim that a
  dispatcher call succeeds, that a 365-day run reaches a terminal state, or that the
  opening-to-year-end hash is stable.
- No committed artifact was used to establish today's status.

---

## Remediation verification (2027-01-02)

Targeted commands run after implementing TL-07 .. TL-18. No full test suite,
whole-repo type check, golden regeneration or docs regeneration was run.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/finance-term-loan.test.ts` | **pass** — 16/16 tests (TL-07..TL-18 regressions) |
| `bun test tests/credit-authority.test.ts` | **pass** — 21/21 tests after updating stale equipment-band/rate expectations |
| `bun test tests/unit/engine/finance-credit-chunk24.test.ts` | **pass** — 32/32 tests after adding machine collateral ids to approved equipment requests |
| `bun test tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts` | **pass** — 17/17 tests (LM-12 unknown/valid collateral kept) |
| `bun test tests/unit/w2-finance.test.ts` | **pass** — 6/6 tests after collateral and capped-net-of-down-payment update |
| `bun test tests/unit/engine/enh-credit-refusal-reasons.test.ts` | **pass on changed cases** — duplicate-year passes; unrelated `pay_off_lien` enabling-tool expectation fails in shared tree (observed `sell_spot` vs expected `borrow_operating_line`) |
| `bun test tests/unit/engine/ledger-cash-observation-surface.test.ts` | **pass** — 5/5 tests |
| `bun test tests/unit/engine/enh-slice-03b.test.ts` | **pass** — 8/8 tests (term-loan readout now includes next-payment fields) |
| `bun test tests/unit/entity-readiness/contractors-farm-lender.test.ts -t "LEND-22"` | **pass** — 3/3 matched tests after adding collateral id |
| `bun test tests/unit/agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` | **pass** — all 22 tests (LCF-02 term-loan covenant exposure) |
| `bun test tests/unit/final-cross-observation.test.ts` | **pass** — all 7 tests |
| `bun test tests/unit/engine/emergency-micro-loan.test.ts` | **pass** — all 16 tests |
| `bun test tests/unit/engine/terminal-nav-hardening.test.ts` | **pass** — all 10 tests |
| `bunx biome check <touched source + tests>` | **pass after `biome format --write`** — no errors; remaining warnings are pre-existing complexity hints |
| `bun run types` | **environment-limited** — terminated at 120 s timeout (no error output before timeout) |

Unrelated shared-tree failures observed while running broader suites (not from this
report, left untouched): covenant-marker tests in `contractors-farm-lender.test.ts`
and `debt-spiral-underwriting.test.ts`, the `pay_off_lien` enabling-tool expectation,
the missing `plan-prompt/*.md` fixtures in `final-finance-schema-deadlines.test.ts`,
and the `get_credit_status.whatIf` provider-schema assertion.

### Parity notes

- `COUNTERPARTY.lender` pre-seeding changes default reputation graph state hashes;
  golden/reference artifacts were not regenerated.
- `CREDIT-*` amortising term loans now carry persisted instalment fields, changing
  snapshot shapes for those loans; no golden/reference regeneration was run.
