# Crop insurance evidence -> readiness -> indemnity seam audit

Prompt: `prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`

Seam: a crop policy whose APH/coverage become filed loss evidence, a
claim-readiness decision, and at most one indemnity or prevented-planting
payment.

- Fixed evidence setup: seed **42**, current ruleset, opening scenario
  "standard diversified farm", horizon **365 days**.
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised).
- Evidence classes: **source-verified** only; **historical** where a prior
  caveat is re-checked.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The policy terms are state and
  catalog derived (`enroll_insurance` ignores caller `aph`, `premiumRate`), the
  loss report refuses `MISSING_DOCUMENT` from derived evidence, readiness is
  evaluated on persisted claim fields, and the day-365 indemnity posts one
  balanced cash entry with a `settledYear` stamp. The prevented-planting path
  and the crop-loss path do not share a claim identity: PP acres never leave
  the indemnity base.
- **Economic result: Incorrect in both directions.** A small PP share is paid
  twice (PP item plus an indemnity computed over all insured acres); a PP share
  above 5% trips the day-365 fraud branch, which denies the indemnity and fines
  25% of the premium on a lawful PP claim.

## Index

| Document | Section-3 stage |
|---|---|
| [stage-1-policy-authority.md](stage-1-policy-authority.md) | 1. Policy authority |
| [stage-2-evidence.md](stage-2-evidence.md) | 2. Evidence |
| [stage-3-readiness.md](stage-3-readiness.md) | 3. Readiness |
| [stage-4-payment.md](stage-4-payment.md) | 4. Payment |
| [stage-5-dedupe.md](stage-5-dedupe.md) | 5. Dedupe |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 1 - Medium 1 - Low 2. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Policy authority | pass | pass | pass | pass | pass | pass | functional |
| 2 Evidence | pass | pass | pass | pass | pass | pass | functional |
| 3 Readiness | pass | pass | pass | partial | pass | pass | partially functional |
| 4 Payment | pass | pass | pass | partial | pass | pass | partially functional |
| 5 Dedupe | pass | pass | pass | **fail** | partial | pass | not functional |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Coverage levels | 65/75/80/85 | `tools/registry/insurance.ts:308-320` | yes |
| APH authority | `aphYieldFromHistory` or catalog profile; caller ignored | `tools/registry/insurance.ts:369-380`, `insurance-engine.ts:436-470` | yes |
| Guarantee | `aph * coverage * projectedPrice` | `insurance-engine.ts:364-371` | yes |
| Indemnity | shortfall x price x **insuredAcres** | `insurance-engine.ts:373-411` | yes |
| PP factor | calibrated per crop (55/60%) | `insurance-engine.ts:414-434` | yes |
| PP claim identity | `pp_claim:<policy>:<event>:<year>` + crop/policy acre pools | `insurance-engine.ts:587-650`, `tools/registry/insurance.ts:843-940` | yes |
| Shared PP/crop-loss key | none | `finance/insurance-night.ts:131-365`, `insurance-engine.ts:681-830` | **no** (F1) |
