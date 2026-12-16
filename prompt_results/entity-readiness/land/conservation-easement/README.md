# Conservation easement (land enterprise) — entity readiness audit

Prompt: `prompts/plan-prompt/land-10-conservation-easement.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Not functional** (economic integrity) / Partially functional technically |
| Technical support | **Partially functional** — catalog row, enrollment, acre removal, duty alerts, termination and clawback exist, but the payment path is exploitable and double-counted. |
| Economic viability | **Not verifiable** as an honest income; the source shows a repeatable 80% mint per enroll/terminate cycle. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-catalog-identity.md](stage-1-catalog-identity.md) · [stage-2-acres-removed.md](stage-2-acres-removed.md) · [stage-3-enrollment.md](stage-3-enrollment.md) · [stage-4-payment.md](stage-4-payment.md) · [stage-5-exit-and-clawback.md](stage-5-exit-and-clawback.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` (6,500¢/acre, duty day 120, payment day 30) · `#enrollLandEnterprise` · `#croppingAcresForLandEnterprise` · `#terminateLandEnterprise` · `#EARLY_EXIT_CLAWBACK_SHARE` (0.2) · `#landEnterpriseNavBucket` · `src/farmbench/engine/scoring.ts#computeNav` · `src/farmbench/engine/events.ts` (`advanceLandEnterpriseNight`).
