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

## Enhancement pass

Re-verified in place against current source; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).

- Re-verified (source-verified): `ecosystemEvidenceValid` (`src/farmbench/engine/ecosystem-markets.ts:200`, `:217-225`), `verifyEcosystemCreditsFromState` (`:498`), credit arithmetic (`:129-149`), rates (`:40`), payment (`:761`), NAV (`:772`, `:581`; `src/farmbench/engine/scoring.ts:155`, haircuts `:814-815`, `:842-843`), clawback (`:784`, `:793`), expiry caller (`src/farmbench/engine/compliance.ts:321`), cancellation caller (`src/farmbench/tools/registry/programs.ts:1212`), enrollment tools (`src/farmbench/tools/registry/advanced-systems.ts:1579`, `src/farmbench/tools/registry/programs.ts:1013`), land-enterprise lease (`src/farmbench/engine/land-enterprises.ts:169`), observation (`src/farmbench/tools/registry/observability.ts:1377`, `src/farmbench/engine/observe-views.ts:1620`).
- Corrected: the note-marker caveat above is only half wrong. The expiry path writes typed fields (`ecosystem-markets.ts:725-727`), but `settle_ecosystem_credits` marks settlement only with `note === 'credits settled'` (`src/farmbench/tools/registry/advanced-systems.ts:1807`, `:1845`), and `ecosystemCreditsSettled` and `financial-lifecycle.ts:249` read that note. Recorded as NEW-02.
- Corrected: FB55-L2's premise that a record may lack `permanenceYears` - enrollment always stamps `min(catalog permanence, contractYears)` (`ecosystem-markets.ts:188`); the expiry-without-permanence-check defect remains.
- New: NEW-01 (enrollment guard asymmetry), NEW-02 (note-marker settlement), NEW-03 (duplicate expiry-settlement owners).
- Not verified: the season-level economic delta and the counterfactual pricing of the credit lens (no dispatcher probe authorized); the advisory `remote_sensing` path was read but not exercised.
- Queries used: `ecosystem` in `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/financial-lifecycle.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/advanced-systems.ts`; `ecosystemPrograms` and `advanceFinancialLifecycles|financialLifecyclesNight` across `src/farmbench`; `ecosystem|Ecosystem` in `lat.md/**/*.md`; `enablingTool` in `src/farmbench/engine/observe-views.ts`.
- Evidence-class summary: 3 original findings - 2 confirmed, 1 corrected; 3 new; all source-verified. No invalidated findings, no superseded findings, no runtime-probed claims.
