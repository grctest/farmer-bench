# Stage 2 - Certification

Persona certifies operators for dangerous work. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Path | Source | Notes |
| --- | --- | --- |
| `hire_worker certifications=...` | `src/farmbench/tools/registry/labor.ts:505-521` | non-empty credentials are refused: `VALIDATION_ERROR` with `enablingTool: manage_workforce` |
| `train_worker certification=...` | `src/farmbench/tools/registry/labor-training.ts:64-114` | runs `attemptCertification` |
| `manage_workforce action=certify` | `src/farmbench/tools/registry/workforce.ts:262-283` | runs `attemptCertification` |
| Exam engine | `src/farmbench/engine/workforce.ts#attemptCertification` (`1000-1142`) | one authority for both tools |

Published exam surface (`engine/workforce.ts:59-62,981-994,1145-1154`): ids `sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant`; cost `6,000c`; base pass probability `0.7` scaled by `min(1, skill / specialty floor)`; max `12` attempts; `7`-day retry cooldown.

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | closed cert id list; unknown id -> `UNKNOWN_PRODUCT` | pass | `CERT_EXAM_IDS`, `attemptCertification` (`1012-1014`) | source-verified |
| Reachable | only an employed worker; cash >= 6,000c; cooldown and attempt cap | pass | `1007-1050` | source-verified |
| Executed | seeded `bernoulli` on stream `labour.cert`, keyed by day, cert:worker, attempts | pass | `1082-1090` | source-verified |
| Effective | pass adds the cert and `TRAINING_SKILL_GAIN`; fail charges the fee and stamps the cooldown | pass | `1090-1142` | source-verified |
| Effective | duplicate credential refused | pass | `ALREADY_CONTAINED` (`1015-1017`) | source-verified |
| Effective | certs enforced at spray/haul activation | pass (spray: `sprayer_applicator` + WPS + specialty + PPE, `registry-work-order-activation.ts:364-399,435-453`; haul: `cdlGateForHaul`, `task-assignments.ts:319-349`, `registry-work-order-activation.ts:538-579`) | source-verified |
| Observable | valid cert list disclosed on failure | pass (`train_worker` returns `validCertifications`, `labor-training.ts:66-76`) | source-verified |
| Durable | certs on the worker record; attempts/cooldown on the worker seam | pass | `workforce.ts:1076-1081,1119-1141` | source-verified |
| Year boundary | retry cooldown near year end | **fail** - `nextAttemptDay = clock.day + 7` with the same `yearIndex` can store a day > 365 (WS-15, Low) | `workforce.ts:1091-1095` | source-verified |

## Trace

1. **Boundary.** `validateToolArgs` accepts `worker_id`, `certification`, `cert` for both tools through the broad dispatch schema (`runner/tool-validation.ts:286-351`).
2. **Handler.** `train_worker` and `manage_workforce certify` normalize the worker and cert ids and call `attemptWorkforceCertification` with `context.seed` (fallback `'farmbench'`).
3. **Engine.** `attemptCertification` validates worker/employment/cert id/duplicate/attempts/cooldown/cash, posts `professional_fees` debit / `cash` credit for 6,000c, increments `certAttempts` on the seam, draws the pass, and on success appends the cert and +skill; on failure stamps `nextAttemptDay`/`nextAttemptYearIndex`.
4. **Enforcement.** `activateOperationWorkOrder` refuses a spray order without `sprayer_applicator` (`NOT_CERTIFIED`), without WPS handling (`REGULATORY_BLOCK`), without the `applicator_respirator` line (`PPE_REQUIRED`) and without the `spray_hand` specialty (`SPECIALTY_REQUIRED`); haul/transport uses `cdlGateForHaul` with the engine-derived distance and the 150-mile exemption. The scheduler re-applies `operatorQualifiedForOperation` every tick (`scheduler/index.ts:61-63`).
5. **Night.** `rollInjury` (`labor-system.ts:253-317`) halves the base hazard for any safety-certified hand (`certifiedRateMultiplier(0.5)`, `safety.ts:6-8`) and multiplies the ergonomic rate by 0.75.

## Notes

- The injuring effect of certification is generic (`isSafetyCertified` is true if *any* safety cert is held), not task-specific: a `cdl` holder gets the same injury discount when spraying. The activation gates are task-specific, the Night discount is not.
- The owner (`W-owner`) has no worker record (`delegation.ts#orgChart:109-128` asserts the owner is not a worker row), so `attemptCertification` can never certify the owner (`workerById` -> `UNKNOWN_WORKER`). On an owner-only farm a haul beyond the CDL exemption is permanently blocked; a hired hand can be certified instead.
- `train_worker`'s description says a named certification "is not granted here", but the handler runs the full exam and can grant it (WS-13).
