# Findings and fixes - crew-development-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| CW-02 (F-CW-01) | Medium | A matching specialty satisfies `operatorQualifiedForOperation` without a named safety certificate for every operation except spray. | **source-verified**: `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` checks `requiredSpecialty` + `WORKER_SPECIALTIES[requiredSpecialty].minSkill`, and returns certification checks only inside `if (operation === 'spray')`. | Map each production operation to its required `SAFETY_CERTIFICATIONS` entry (or require a generic field-work certificate for plant/harvest/till) and enforce it before binding. | Positive: an uncertified hand with the right specialty is refused for harvest; a certified one binds. Negative: current code binds both. |

## Resolved items re-checked (not re-reported)

- CW-03: `nextDutyCompletionId` plus a lastDoneDay/interval guard prevents same-day duplicate duty completions; notices use `uniqueNoticeId` (stage 5).
- CW-01: `setSpendLimit` rejects limits above `MAX_SPEND_AUTHORITY_CENTS` with `AUTHORITY_EXCEEDED` (stage 4).
