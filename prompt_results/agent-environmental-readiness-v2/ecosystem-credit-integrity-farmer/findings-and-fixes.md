# Findings and fixes — ecosystem-credit-integrity-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (5)

### Medium — Counterfactual uses a traceability proxy seam [source-verified]
The committed-artifact counterfactual for this lens proxies stewardship through traceability markers rather than metering the actual habitat/low-drift practice gating in certifications.ts (:331/:305), so real-stewardship versus paper-enrollment reward is only partly proven.

**Fix:** Replace the proxy with a paired lens that toggles the real certificationHabitatWorkRecorded / certificationLowDriftTicketRecorded predicates at the same seed and asserts NAV/payment delta.

**Positive regression:** The real-stewardship arm earns verified credits and higher NAV than the enrolled-but-unverified arm.

**Negative regression:** A paper-only enrollment arm earns no payment; lens id drift fails loudly.

### Low — Two easily confused enrollment paths [source-verified]
land-enterprises.ts#enrollLandEnterprise (:147) and the ecosystem program enrollment entry are both exposed; the docs/tools do not make clear which one satisfies the verification predicate.

**Fix:** Name the canonical enrollment tool in both tool descriptions and reject the non-canonical path with an enablingTool pointing to the canonical one.

**Positive regression:** An agent can pick the enrollment path that verification actually reads.

**Negative regression:** The legacy path cannot silently enroll a program that later fails verification.

### Low — Free-text note marker guards NAV [source-verified]
ecosystemNavCents (:715) is included in NAV, but settlement relies on a free-text 'credits settled' note marker rather than a typed state field, so the marker can drift from actual verification.

**Fix:** Replace the note marker with a typed settlement flag written by verifyEcosystemCreditsForYear (:397) and read by the NAV path.

**Positive regression:** NAV includes credits only after a typed verified/settled flag exists.

**Negative regression:** A forged note string cannot add credits to NAV; an unverified record is excluded.

### Low — Verification contract-year base can diverge from season horizon [source-verified]
verifyEcosystemCreditsForYear (:397) keys on a contract year that is not guaranteed to align with the 365-day season clock, so accrual/payment can reference a different horizon than the run.

**Fix:** Derive the contract-year base from the season clock at enrollment and carry it into both verification and payment.

**Positive regression:** Credits verified at season end match the enrolled contract year.

**Negative regression:** A cross-year record cannot be paid twice; mismatched years fail verification.

### Low — Accepted action labels not surfaced on rejection [source-verified]
Rejections from practice-gated enrollment do not list the accepted action labels, so the agent cannot tell which stewardship record would satisfy the gate.

**Fix:** Include acceptedLabels/requiredPractice from certifications.ts in the rejection payload with an enabling tool.

**Positive regression:** A rejected enrollment tells the agent exactly which habitat/low-drift record to create.

**Negative regression:** No accepted label is advertised when the gate is unrelated to practices.

## Resolved since the prior audit

- **Uncalled permanence clawback / expiry helpers — RESOLVED.** ecosystem-markets.ts#ecosystemPermanenceClawback (:727) has a live caller at :785 and #expireEcosystemRecords (:581) is called from compliance.ts:250, so both now execute in the season loop. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR (:33), #ecosystemCreditUnits (:118), #ecosystemCreditPaymentCents (:704) **[source-verified]**
- ecosystem-markets.ts#verifyEcosystemCredits (:344), #verifyEcosystemCreditsForYear (:397), #ecosystemPermanenceClawback (:727), #expireEcosystemRecords (:581), #ecosystemNavCents (:715) **[source-verified]**
- land-enterprises.ts#enrollLandEnterprise (:147) **[source-verified]**
- certifications.ts#certificationHabitatWorkRecorded (:331), #certificationLowDriftTicketRecorded (:305); reputation.ts#regulatorStandingView (:434) **[source-verified]**

