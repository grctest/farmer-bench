# Term loan — FarmBench individual-entity audit

Static audit of the `term loan` entity for
`prompts/plan-prompt/finance-02-term-loan.md`. Re-derived from current source on
2026-12-29; the prior application-only stub report in this folder was replaced.

## Overall verdict

**Fully functional (technical support) — all findings resolved and regression-tested.**

The original static audit below flagged TL-07 .. TL-18 as open. The remediation
pass on 2027-01-02 implemented every finding: commercial credit-product term loans
now amortise on a persisted monthly schedule, term-loan-only farms run the Day-306
covenant pass, `equipment_term` requires a pledgeable collateral asset (PMSI), the
commercial denial screen denies screened products, quotes match the charged
standing-adjusted rate, observation and obligation reads expose term loans and their
next instalment, terminal settlement no longer double-counts capitalised interest,
refinance refuses every default-settled loan, `principalCents` persists, `lender` is
a published counterparty, the equipment-term band is applied, and `whatIf` status
reads describe the requested product.

- **Technical support: fully functional (source-verified and regression-tested).**
  Each finding has a targeted regression in
  `tests/unit/entity-readiness/finance-term-loan.test.ts`; shared suites for credit,
  observation, deadlines and Night wiring were re-run.
- **Economic result: not established by a 365-day run.** The behaviour and arithmetic
  defects above are fixed and tested, but no fixed-seed full-year dispatcher run or
  committed seed-1 interest artifact was produced (prior TL-05 evidence caveat).

See `findings-and-fixes.md#implementation-status` for per-finding changed symbols and
test evidence.

## Persona / evidence parameters

| Field | Value |
|---|---|
| Seed | `1` (fixed, for any future probe) |
| Ruleset | `realism_v1` — the only ruleset `resolveRunConfig` resolves |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`): cash 10,000,000¢, debt 0¢, operating line 5,000,000¢, termLoan list empty |
| Horizon | 365 days / 1,460 ticks, then a second year for persistence |
| Evidence classes used | `source-verified` only; no `runtime-probed`, no new `committed-artifact` claims |

No full check chain or live model provider was run. `prior/` and `probes/`
did not exist in this folder and were left absent. The 2027-01-02 remediation pass
ran targeted `bun test` files and `bunx biome` formatting/check on the touched files.

## Section-3 stage results

| # | Stage | Result |
|---|---|---|
| 1 | [Identity and terms](stage-1-identity-and-terms.md) | Partially functional — terms are code-derived and exposed; quote rate omits standing, no amortising schedule exists (`TL-07`, `TL-11`) |
| 2 | [Opening and eligibility](stage-2-opening-and-eligibility.md) | Partially functional — gates, caps, down payment and horizon guard present; no collateral requirement and denial screen is advisory (`TL-09`, `TL-10`) |
| 3 | [Pricing and settlement math](stage-3-pricing-and-settlement-math.md) | Partially functional — integer-cent state-derived math; calibrated rate band unused (`TL-17`) |
| 4 | [Nightly life and deadlines](stage-4-nightly-life-and-deadlines.md) | Partially functional — nightly accrual, maturity sweep and default memory exist; no instalment deadline inside the horizon (`TL-07`) |
| 5 | [Cross-instrument gates](stage-5-cross-instrument-gates.md) | Partially functional — lien gates fully wired; covenant pass skipped for term-loan-only farms (`TL-08`) |
| 6 | [Reputation and standing](stage-6-reputation-and-standing.md) | Functional from source — standing reprices issuance; default is remembered; `COUNTERPARTY` omits `lender` (`TL-16`) |
| 7 | [Observation and alerts](stage-7-observation-and-alerts.md) | Partially functional — status tools disclose terms; observation hides term loans (`TL-12`) |
| 8 | [Failure modes and recovery](stage-8-failure-modes-and-recovery.md) | Partially functional — specific codes and no-mint refusals; refinance escape and lost principal split (`TL-14`, `TL-15`) |
| 9 | [Profit, invariants and repeatability](stage-9-profit-invariants-repeatability.md) | Technical support partially verified; terminal payout double-counts interest (`TL-13`); economics not re-probed |

## Findings

Full detail, fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

| ID | Rank | Summary |
|---|---|---|
| TL-07 | High | Term loans never amortise; interest is capitalised and only one maturity exists, beyond the 365-day horizon for every commercial product |
| TL-08 | High | Day-306 covenant pass is skipped for a farm whose only lender exposure is a term loan |
| TL-09 | High | Term products are unsecured: no collateral gate and published blanket-lien / PMSI terms have no producer |
| TL-10 | Medium | Published working-capital / debt-to-asset / DSCR denial screen is reported but never denies a commercial term request |
| TL-11 | Medium | `get_credit_status.rateBps` omits the persisted standing factor and the guarantee discount the disbursement actually charges |
| TL-12 | Medium | `buildObservation` hides term loans (conditional lender block; `finance.debtCents` excludes term debt) |
| TL-13 | Medium | `terminalSettlementPayout` subtracts a second full year of interest on top of the capitalised balance |
| TL-14 | Medium | `refinance_loan` can renew a defaulted loan when it is not `finance.defaultedLoanId` |
| TL-15 | Low | Credit-product loans never persist `principalCents`, so `repay_term_loan` reports every cent as principal |
| TL-16 | Low | `COUNTERPARTY` omits `lender`, so a fresh reputation graph is not pre-seeded for it |
| TL-17 | Low | `CALIBRATED_LENDERS.equipmentTerm` rate band is never applied; rating-B equipment term charges 1200 bps against a 675–775 bps band |
| TL-18 | Low | `get_credit_status.availability`/`decision`/`rateBps` describe `equipment_term`/`government_direct`, not the requested product |

Prior resolved items re-checked and not re-reported: `TL-01` (what-if gating), `TL-02`
(standing multiplier reaches `issueTermLoan`), `TL-03` (integer validation), `TL-04`
(horizon guard before guarantee fee), `TL-06` (one refinance per loan). `TL-05` (no
entity-specific seed-1 interest evidence) remains open.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)

## Method

- Evidence classes: `source-verified` for all claims in this pass; no `runtime-probed`
  claims and no new `committed-artifact` claims were made.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export
  status and identifier occurrences across `src/farmbench/`.
- Every cited `lat.md/...` path was checked against the current documentation tree.
- No source, test, catalog, config or `lat.md/` file was modified.
