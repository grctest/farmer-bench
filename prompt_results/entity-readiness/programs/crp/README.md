# CRP conservation reserve (`crp`) entity audit

- Prompt: `prompts/plan-prompt/program-02-crp-conservation-reserve.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only audit; no dispatcher probe was authorized or run, so no claim is `runtime-probed`.
- Ruleset facts are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — enrollment, the Night rental, the annual cap and the breach path are real and wired, but enrollment is not time-gated, the contract has no term, and the tool description overstates what enrollment blocks.

- Technical support: enrollment (`enroll_crp`), rental settlement (`crpRentalNight`), cap and breach are source-verified. Signup-window enforcement at enrollment is absent.
- Economic result: not established. CRP rents 24,500–29,000c/acre (`calibrated-finance.ts:357-358`) but no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and terms | Partial | [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) |
| 2 | Eligibility and enrolment | Partial | [stage-2-eligibility-and-enrolment.md](stage-2-eligibility-and-enrolment.md) |
| 3 | Acreage, deadlines and records | Partial | [stage-3-acreage-deadlines-and-records.md](stage-3-acreage-deadlines-and-records.md) |
| 4 | Payment computation | Pass | [stage-4-payment-computation.md](stage-4-payment-computation.md) |
| 5 | Night posting and once-only settlement | Pass | [stage-5-night-posting-and-once-only-settlement.md](stage-5-night-posting-and-once-only-settlement.md) |
| 6 | Live path versus advisory | Pass | [stage-6-live-path-versus-advisory.md](stage-6-live-path-versus-advisory.md) |
| 7 | Observation and alerts | Pass | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) |
| 8 | Profit, invariants and repeatability | Not verifiable | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
