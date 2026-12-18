# Verification and limits — term loan (current source re-audit)

## Scope actually executed

- Read (design intent, current docs): all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; focused on `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` used to establish status.
- Read (current source): `src/farmbench/engine/finance.ts` (`issueTermLoan`, `borrowOperatingLine`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `repayTermLoan`, `settleDueCreditDisbursements`, `requestEmergencyMicro`), `credit.ts` (`creditDecision`, `creditProductAvailable`, `creditRateBps`, `lenderStandingTermFactor`, `recordLoanDefaultConsequences`, `CREDIT_PRODUCT_TERM_DAYS`, `pledgedCollateralValueCents`, `hasPendingCreditDisbursement`), `lender.ts` (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY`, `lienSaleGuard`, `lienSaleStatusForLot`, `covenantInputsFromState`, `covenantResults`, `checkLenderCovenants`, `recordPendingPledge`), `reputation.ts`, `covenant-markers.ts`, `finance/lending-night.ts`, `finance-system.ts`, `finance/obligations-night.ts`, `observe-alerts.ts`, `observe.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`, `input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `tools/registry.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`.
- Searched for callers of every named helper (`issueTermLoan`, `serviceDueTermLoans`, `creditDecision`, `lenderStandingTermFactor`, `lienSaleGuard`, `withCovenantMarker`, `recordPendingPledge`, `borrowOperatingLine`, `recordDefaultReputation`, `fallbackArgKeysFor`, `handlerArgSurfaceFor`, `unsupportedToolArgs`).
- Wrote only the 12 report Markdown files under `prompt_results/entity-readiness/finance/term-loan/`. No source, test, catalog, config or `lat.md/` file was modified.

## Not run

- No `bun test`, no test harness, no full check chain, no CI check.
- No `lat locate` invocation (direct reads were sufficient); no live model provider / LLM API.
- No fixed-seed dispatcher probe: skipped per operator instruction. Runtime behavior is **not re-probed**; persona for a future probe: seed `1`, default ruleset, standard opening scenario, 365-day horizon.
- No committed artifact used as proof of today's behavior.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All nine stage matrices, traces and findings TL-A..TL-F |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes TL-01–TL-06 and the prior `TERM-A..D` report; cross-checked against current source, not trusted as open |

## Severity ranking and counts

Critical 0 · High 1 (TL-A) · Medium 3 (TL-B, TL-C, TL-D) · Low 3 (TL-E, TL-F, TL-G). Seven open findings total; the authoritative list with fixes and regressions is `findings-and-fixes.md` (TL-A..TL-G).

## Confidence and limits

- **High confidence** on the structural loop: all nine stages are traced to live callers, with unique registry entries, balanced ledger postings, Night composition, invariant checks and NAV treatment.
- **High confidence** on TL-A (generated schema admits `premiumRate`, handler never reads or echoes it) and TL-B (eligibility validation absent only on the `request_credit` collateral path).
- **Medium confidence** on TL-C/TL-D: the missing notices/markers are clear in source; whether they are intended policy (forced-liquidity draws as consented) is a product decision, so the finding is framed as hidden-state/agent-friction rather than a money-mint defect.
- **Low confidence / Not verifiable** on economics: no fixed-seed 365-day reconciliation or second-year repeat was run; no entity-specific seed-1 interest evidence exists (TL-05 caveat).
- A source-only audit can establish the defects above, but cannot claim runtime success of the dispatcher path.
