# Stage 3 — Certification and training

The agent pays for seeded exams, expects real safety certificates that unlock dangerous work, and expects training spend to move skill.

## Intended behavior

`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` says `attemptCertification` charges a seeded exam on the `labour.cert` stream, a pass grants a real safety certificate and raises skill. `lat.md/environmental-systems.md#Worker safety` lists the closed certification set and says `certifiedRateMultiplier` halves the hazard rate for certified operators. `lat.md/machinery-labor.md#Hiring, morale, and comp` describes `trainWorker` as the skill/retention lever.

## What works now

- `attemptCertification` (`src/farmbench/engine/workforce.ts:402-500`) is fully implemented: it validates the worker and the closed `CERT_EXAM_IDS` (`:503-508`), rejects duplicates and over-cap attempts, checks cash, posts a balanced `professional_fees`/`cash` ledger entry (`:426-450`), increments `certAttempts`, then rolls `bernoulli(CERT_EXAM_BASE_PASS_PROB * min(1, skill/0.6), seed, 'labour.cert', day, certification, 0)` (`:457-465`). On a pass it appends the certificate to the worker and raises skill by `TRAINING_SKILL_GAIN = 0.1` (`:471-499`).
- The exam ids match the safety set exactly: `CERT_EXAM_IDS` (`workforce.ts:503-508`) = `SAFETY_CERTIFICATIONS` (`src/farmbench/engine/safety.ts:55-59`).
- Certificates genuinely gate dangerous work. `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:180-221`) requires **both** `sprayer_applicator` and `wps_handler` for a `spray` order and `cdl` (past the exemption) for `haul`/`transport_machine`; `evaluateWorkSafety`/`certifiedRateMultiplier` (`safety.ts:5-14,65`) halve the hazard for certified operators. Probe: after one `sprayer_applicator` pass, W-1's `certifications` became `["sprayer_applicator"]` and `skill` went `0.9 → 1.0`; the readiness `qualifiedOperations` still lacked `spray` (correct — `wps_handler` was also required).
- `manage_workforce action=certify` (`src/farmbench/tools/registry/workforce.ts:149-170`) exposes the exam and returns the code/data; `get_safety_status` publishes the required certifications.

## What is broken or missing now

- **CD-4 (Medium): exam RNG is not worker-addressed.** The `bernoulli` coordinate at `workforce.ts:457-465` is `(day, certification, 0)` with no worker id. Two hands attempting the same certificate on the same day draw the same value; more importantly, a hand that fails an exam and retries **on the same day** re-rolls the identical value, so every retry deterministically fails while still charging $60 (`CERT_EXAM_COST_CENTS`, `:46`). The tool result does not tell the agent why. Seed-1 probe: both W-1 and W-2 certifying `sprayer_applicator` on day 1 both passed (shared draw).
- `manage_workforce certify` errors (e.g. `CERT_EXAM_FAILED`, `INSUFFICIENT_FUNDS`) do not surface the exam cost/pass probability or the next eligible day, so an agent cannot plan a budget for retraining.
- The `equipment_training` certificate has no consumer in `operatorQualifiedForOperation` (only spray/haul are gated there); its effect is limited to the generic safety multiplier, so its value to the persona is thin.

## Exact fixes

1. Add the worker id (and attempt number) to the exam draw in `workforce.ts:457-465`, e.g. `bernoulli(p, seed, 'labour.cert', clock.day, `${certification}:${workerId}`, attempts)` so retries on later attempts/days can actually change outcome and different workers get independent draws.
2. On `CERT_EXAM_FAILED`, return `costCents: CERT_EXAM_COST_CENTS`, the next-day hint (`nextAttemptDay: clock.day + 1`) and the pass probability in the `manage_workforce` tool data (`workforce.ts:registry:165-169`), so repeated same-day spending is avoidable.
3. Wire `equipment_training` into a concrete gate (e.g. `machine_operator` specialty eligibility or a `machine_operator`-only work-order check) in `scheduler/index.ts:180-221`, so the persona has a reason to buy it.
