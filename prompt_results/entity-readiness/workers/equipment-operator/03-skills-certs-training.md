# Stage 3 — Skills, certifications and training

**Verdict: Partially functional (source-verified).** Hiring sets skill in 0.3–2.0, `trainWorker` raises skill, `attemptCertification` grants persisted `sprayer_applicator` and `wps_handler` certs, and missing certs block spray dispatch with specific codes. The `machine_operator` specialty (`minSkill 0.6`) is consumed by `SPECIALTY_FOR_OPERATION` and enforced at binding.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `train_worker` (`labor.ts`), `manage_workforce` (`certify`) and `promote_worker` are single registry entries with closed schemas | Pass |
| **Reachable** | Certification requires an employed worker, cash ≥ exam fee, cooldown elapsed and attempts < `MAX_CERT_ATTEMPTS` | Pass |
| **Executed** | `trainWorker` (+0.1, cap 2.0) and `attemptCertification` mutate `WorkerState` on success; failure stamps cooldown | Pass |
| **Effective** | `workerSkillFactor` multiplies harvest settlement and livestock grading; certs read by scheduler qualification from persisted `WorkerState.certifications` | Pass |
| **Observable** | Worker view exposes skill, certs, cert attempts, exam pass probabilities and `qualifiedOperations` | Pass |
| **Durable** | Certs/skill on `WorkerState`; `assertLabourWorkers` bounds skill 0.3–2 | Pass |

## Complete trace

- **Skill range/default:** `hire_worker` validates `skill ∈ [0.3, 2]` (`tools/registry/labor.ts:449-460`) and clamps explicit skill to the weekly market ceiling. `hireMarketCandidate` (`labour-management.ts`) generates candidates between 0.3 and 2, reliability 0.6–0.98.
- **`workerSkillFactor`** (`src/farmbench/engine/workforce.ts:1342`): `0.9 + performance*0.1 + min(0.1, max(0, skill-0.5)*0.1)`, reduced by a fatigue debit above 50. Callers: `crop-completion-harvest.ts:1464`, `tools/livestock/registry-livestock.ts:1753`, `tools/registry/labor.ts:1285`. It scales real output, not a display field.
- **Training:** `train_worker` → `trainWorker` (`labour-management.ts`): +0.1 skill capped at 2.0, posts training cost through the ledger.
- **Certifications:** `CERT_EXAM_IDS` (`workforce.ts`) = `sprayer_applicator`, `wps_handler`, `cdl`, `equipment_training`, `livestock_safety`, `vet_assistant`; `CERT_EXAM_COST_CENTS = 6000`; `attemptCertification` (5.0) checks employed, known cert, already held, max 12 attempts, 7-day absolute-day cooldown, cash; posts `professional_fees`; seeded Bernoulli pass probability `0.7 * min(1, skill / floor)`; pass appends the cert (deduped) and raises skill +0.1; failure stamps the cooldown. Exposed through `manage_workforce` action `certify` and `train_worker` with a cert name.
- **Specialty wiring:** `WORKER_SPECIALTIES` (`workforce.ts`) — `machine_operator: 0.6`, `spray_hand: 0.6`, `milker/stockperson: 0.5`, `flower_cutter: 0.6`. `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts`) maps till/plant/fertilize/harvest/haul/transport_machine/roll/mulch/stone_pick/bale/mow/rake/irrigate/construct → `machine_operator`, spray → `spray_hand`, milking → `milker`. `operatorQualifiedForOperation` checks the specialty and its `minSkill` floor.
- **Spray cert gate:** `SPRAY_REQUIRED_CERTIFICATION` / `WPS_REQUIRED_CERTIFICATION` are consumed in `operatorQualifiedForOperation` (both) and in activation (`NOT_CERTIFIED` for the applicator; `evaluateWorkSafety('pesticide_handling')` → `REGULATORY_BLOCK` for WPS). Not advisory.
- **Scheduler / Night callers:** activation gate on `activate_work_order` / `delegate_work_order` / `resume_work_order`; scheduler re-checks `operatorQualifiedForOperation` on each progress tick.
- **Persisted state / invariants:** `WorkerState.certifications`, `training`, `skill`; certs survive snapshots.
- **Observation:** `get_observation` worker view exposes `certifications`, `certAttempts`, `certExamPassProbabilities`, `specialty`, `qualifiedOperations`.

## Findings

- **OPE-09 (Low):** see Stage 1 (market-ceiling skill default).
- The certification gate is a real blocker, not a warning; no new finding.
