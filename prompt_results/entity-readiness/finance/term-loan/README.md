# Term loan — entity readiness audit

Prompt: `prompts/plan-prompt/finance-02-term-loan.md`. Re-run of the same entity on the **current** source tree (git `4c62961e38f42ee96f835bfa86c49eb29e50672b`, 2026-12-16). Every finding below was re-derived from `src/` and `lat.md/`; the prior report in this folder is treated as a historical lead only.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — underwriting, issuance, nightly accrual/servicing, default memory, covenant/lien gates, reputation re-pricing, observation, balanced ledger and NAV are live and state-derived. Gaps remain in provider-schema parity (a caller rate key is silently ignored), collateral-attachment validation on `request_credit`, silent Night auto-draws and a silent term-loan default. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe was run and no tests were run; no entity-specific seed-1 interest/settlement evidence exists. |

### Persona record (for any future authorized probe)

- Seed: `1`
- Ruleset: default / standard
- Opening scenario: standard opening state
- Horizon: 365 days, four phases per day (1,460 ticks)
- Runtime behavior: **not re-probed** (fixed-seed dispatcher probe skipped per operator instruction; no live model provider invoked).

## Evidence classes used

- **source-verified**: all stage claims and findings below (derived from current `src/` and `lat.md/`).
- **committed-artifact**: none relied upon for current status.
- **runtime-probed**: none.
- **historical**: prompt notes TL-01–TL-06 and the prior `TERM-A..D` report — cross-checked against today's source, not trusted as open.

## Findings summary

| ID | Severity | Title |
|---|---|---|
| TL-A | **High** | `request_credit` provider schema admits a caller rate key (`premiumRate`) that the handler silently ignores; `PRICE_ARGS_USED_BY_TOOL` falsely whitelists `premiumCents` |
| TL-B | Medium | `request_credit`'s optional `collateralId` bypasses the eligibility validation that `pledge_collateral` enforces |
| TL-C | Medium | Night auto-draws to service/cover term debt post no notice and no `no_new_debt` marker, unlike the manual operating-line draw |
| TL-D | Medium | A serviced term-loan default is remembered in state but posts no notice or alert |
| TL-E | Low | Credit/status rate quotes omit `lenderStandingTermFactor`, while `issueTermLoan` re-prices at disbursement |
| TL-F | Low | `refinance_loan` does not re-apply standing at refinance and does not guard a cross-year replacement |
| TL-G | Low | Ordinary term-loan deadline names a read-only tool instead of the voluntary repayment tool |

Counts: Critical 0 · High 1 · Medium 3 · Low 3.

## Resolved since prior audit (not re-reported as open)

- **TL-01** — caller filing flags gated under `whatIf`: `src/farmbench/tools/registry/finance.ts#get_credit_status` echoes `rating`/`product`/amount/filing keys in `ignoredArgs` unless `whatIf`; `request_credit` echoes filing flags. Source-verified resolved.
- **TL-02** — standing multiplier reaches term terms: `src/farmbench/engine/credit.ts#lenderStandingTermFactor` is applied in `src/farmbench/engine/finance.ts#issueTermLoan` and in `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`. Source-verified resolved.
- **TL-03** — fractional amount returns `VALIDATION_ERROR`: `request_emergency_micro`, `borrow_operating_line`, `repay_term_loan` all check `Number.isSafeInteger`. Source-verified resolved for those paths.
- **TL-04** — horizon guard posts no guarantee fee: `request_credit` returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee-fee ledger write. Source-verified resolved.
- **TL-05** — no entity-specific seed-1 interest evidence: still a caveat; no probe was authorized, so economics remain Not verifiable.
- **TL-06** — one refinance per loan: `refinance_loan` returns `ALREADY_REFINANCED` for a source loan that is itself a refinance or already has a `-refi-` replacement. Source-verified resolved.
- **Prior TERM-B** (permanent `new_debt_without_consent`): resolved — `src/farmbench/engine/covenant-markers.ts#withCovenantMarker` is year-scoped and `checkLenderCovenants` clears both input markers on a clean day-306+ check.
- **Prior TERM-D** (zero rate accepted): not re-reported — `issueTermLoan`'s zero rate is intentional for emergency micro draws (`requestEmergencyMicro` posts `annualInterestBps: 0` and accrues a flat period charge); all other issuance paths compute positive rates.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/finance.ts#issueTermLoan` · `#serviceDueTermLoans` · `#accrueTermLoanInterest` · `#settleDueCreditDisbursements` · `#repayTermLoan` · `src/farmbench/engine/credit.ts#creditDecision` · `#lenderStandingTermFactor` · `#recordLoanDefaultConsequences` · `src/farmbench/engine/lender.ts#LENDER_COVENANTS` · `#COVENANT_CHECK_DAY` · `#lienSaleGuard` · `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` · `#covenantsNight` · `src/farmbench/tools/registry/finance-credit.ts#request_credit` · `src/farmbench/tools/registry/finance.ts#get_credit_status` · `#repay_term_loan` · `#refinance_loan`.
