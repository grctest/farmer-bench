# Verification — ecosystem credit integrity

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**. No source, test, catalog, config or `lat.md` file was modified.

## What was verified (source-verified)

- Enrollment is a real state change gated by practice/crop eligibility and duplicate/stacking guards.
- Credit units are acres × years × rate reduced by uncertainty; payment is units × program price.
- Verification is state-backed and fail-closed on missing evidence, but confirms logged operations rather than outcomes.
- Expiry runs from the Night compliance sweep and settles verified credits; clawback is reachable from the programs tool.
- Credits enter NAV for verified, unsettled records, net of registry fee.

## What was not verified

- No runtime probe, so no stage is `runtime-probed`.
- The season-level economic result of a stewardship-vs-paper strategy.
- Whether the counterfactual harness prices the credit lens; the only forage/credit-adjacent lenses are sale-price proxies, not outcome-based.

## Queries used

- `ecosystemPermanenceClawback|expireEcosystemRecords|ecosystemNavCents|verifyEcosystemCreditsForYear|ecosystemCreditPaymentCents|verifyEcosystemCreditsFromState`
- `enrollLandEnterprise|ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR|ecosystemCreditUnits`
- `cancelEcosystemEnrollmentRecord|ecosystemPendingClawbackCents|ecosystemCreditsNavCents`
- `ecosystem|enroll_ecosystem` in `tools/registry/advanced-systems.ts`

## Evidence summary

| Claim | Class |
|---|---|
| Accrual and payment are real arithmetic | source-verified |
| Verification is state-backed | source-verified |
| Clawback and expiry have live callers | source-verified |
| NAV inclusion | source-verified |
| Season profit delta | not re-probed |

## Notes on prompt-note caveats

The "settlement keys on a free-text note marker" caveat was not confirmed: the settlement once-guard uses typed `settledYearIndex`/`settledDay` fields. The traceability-proxy caveat is confirmed and recorded as FB55-M1.
