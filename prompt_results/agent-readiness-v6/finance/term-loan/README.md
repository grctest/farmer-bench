# Term loan — individual-entity readiness audit (re-run vs current source)

Entity: `term loan`, a longer-dated amortising obligation collateralised by land and machinery. Re-audited 2026-11-28 against current `src/` and `lat.md/`; every prior gap re-derived, none inherited on trust.

## Verdicts
- **Overall: Partially functional.** Term issuance, underwriting, nightly accrual/service, covenant and lien gates, default memory and balanced settlement are live from persisted state. Three gaps remain: lender standing does not widen the rate, per-entity economics are not evidenced, and refinance bypasses the duplicate-id guard while capitalising a compounding fee.
- **Technical support: Partial** — `issueTermLoan` terms validation and posting (`finance.ts`), `creditDecision` underwriting, lending-night accrual/service, covenant constants and lien gate (`lender.ts`) are source-verified. Residual: TL-02, TL-05, TL-06.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized and no per-instrument interest figure is published.

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| TL-01 | Medium | **RESOLVED** | `tools/registry/finance.ts:969,1008-1022,1051` — override keys gated in `whatIf`, echoed in `ignoredArgs`. |
| TL-02 | Medium | **OPEN** | `credit.ts#creditRateBps:677` / `lending-night.ts#interestAccrualNight:78-84` ignore lender reputation and `reputationTermsMultiplier`. |
| TL-03 | Medium | **RESOLVED** | `finance.ts#borrowOperatingLine:238` throws `ToolInputError`; `tools/registry/finance.ts:271` returns `VALIDATION_ERROR`. |
| TL-04 | Medium | **RESOLVED** | `finance-credit.ts:308-325` returns `LEAD_TIME_EXCEEDS_HORIZON` before fee posting. |
| TL-05 | Medium | **OPEN** | `README.md:3-5` limits the scripted artifact to reproducibility evidence; no seed-1 term-loan driver. |
| TL-06 | Low | **OPEN** | `tools/registry/finance.ts#refinance_loan:478-511` builds `loan.id + "-refi"` and mutates `termLoans` directly; 1% fee capitalised, repeatable with compounding fees. |

**Open count: 3 (Medium 2, Low 1, High 0, Critical 0). Now-fixed: 3 (TL-01, TL-03, TL-04).**

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default). |
| Opening scenario | `standard` (365-day, 4-phase clock). |
| Horizon | 365 days / 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | State-derived terms; forged flags now ignored (TL-01 resolved). |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Eligibility/collateral live; horizon guard + refinance gap (TL-04 resolved, TL-06 open). |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Integer gate (TL-03 resolved); capitalised fee (TL-06). |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Accrual/service live; horizon guard (TL-04 resolved). |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Covenant day 306, thresholds and lien gate live. |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Defaults remembered; rate not widened (TL-02 open). |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | `get_credit_status` echoes ignored args (TL-01 resolved). |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Fractional/horizon faults now clean; refinance/lien gaps remain. |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Ledger/NAV/invariants hold; economics not evidenced (TL-05). |

## Supporting documents
- `findings-and-fixes.md` — ranked open findings, exact fixes, positive/negative regressions, now-fixed items.
- `verification.md` — evidence matrix, evidence classes, non-probes, resolved-claim diff.

## Scope guardrails observed
No source, test, catalog, config, `lat.md/`, prompt or reference artifact was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after current-source findings were formed.
