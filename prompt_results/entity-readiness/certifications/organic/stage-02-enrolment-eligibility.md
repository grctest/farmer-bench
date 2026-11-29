# Stage 2 — Enrolment and eligibility (`organic` re-run)

**Stage verdict:** Partially functional — state-gated enrolment with fee and duplicate guard; practice gate narrower than advertised for this entity.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `apply_certification` phase M/A/E, aliases certification/certificationId/certification_id/program, acres, confirm, answers, notes (`certification.ts:42-65`). | source-verified |
| Reachable | Duplicate check (`certification.ts:85-99`), acres ≤ total field acres (100-115), `CONFIRM_REQUIRED` for unreachable (122-142). | source-verified |
| Executed | State-derived practice gate (143-150); cash check (151-157); ledger debit marketing / credit cash (158-174). | source-verified |
| Effective | Dated application with fee 3,000¢/acre × acres and precomputed certifiedAt (`createCertificationApplication:696-734`). | source-verified |
| Observable | Success data: applicationId, name, feeCents, transitionYears, daysRemaining, premiumPct (192-204); no annualRecordRequirement. | source-verified |
| Settled | Cash recomputed from ledger (`certification.ts:185-188`); rejected application returns original state. | source-verified |
| Repeatable | Second enrolment returns `ALREADY_ENROLLED` with the existing application id. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| State-gated practice | `certifications.ts#certificationPracticeReady:303-379` | source-verified | No category-specific practice gate: commodity acreage check only (beneficials of `certificationPracticeReady:316-328,372-378`). |
| Fee charged once | `certification.ts:151-189` | source-verified | Reproduces |
| Duplicate rejected | `certification.ts:85-99` | source-verified | Reproduces |
| Caller answers ignored | `certification.ts:66-74,143` | source-verified | Reproduces — forgery-resistant |
| Record obligation in success payload | `certification.ts:192-204` | source-verified | Only via get_certifications |

## Analysis

A rejected application posts no fee: every guard returns the untouched `state`. For this entity the 1-year transition means a plain day-1 enrolment is refused with `CONFIRM_REQUIRED` unless the agent passes `confirm:true`, which charges the fee but still pays no in-year premium.

## Findings carried by this stage

None reproduced in current source.
