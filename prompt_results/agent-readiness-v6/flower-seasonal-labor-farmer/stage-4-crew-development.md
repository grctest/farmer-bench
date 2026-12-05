# 98 Stage 4 — Crew development

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `train_worker` (`TRAINING_COST_CENTS=12_500`, `TRAINING_SKILL_GAIN=0.1`, `labour-management.ts:113-120`), `coach_worker`/`promote_worker` (`labor-training`/`labor-performance` entries), `get_worker_performance` |
| Reachable | Pass | Employed-hand prerequisites enforced by handlers |
| Executed | Pass (generic) | `advanceWorkerPerformanceNight` runs in the Night domain passes (`labor-system.ts:828`), EWMA-scoring verified/finished tasks once (`worker-performance.ts:232+`); `moraleBand`/`resignationRisk` (`crew-morale.ts:6-13`) feed a real Night quit draw (`labor-system.ts:1155-1184`) |
| Effective | **Fail for flower cuts** | The credited multiplier `workerSkillFactor` (skill + performance − fatigue debit, `workforce.ts:1121-1140`) is applied only in the **non-flower** harvest settlement (`crop-completion-harvest.ts:1255`). Flower harvest returns early (`crop-completion-harvest.ts:399-407`) into `applyFlowerHarvestCompletion`, whose value factor is `base_price × quality.valueFactor × bookedHoursFactor` (`crop-completion.ts:1485-1490`) — booked hours from acres only, no skill/performance/fatigue term (SL-07). Training a cutter therefore cannot improve a flower cut's grade, value, or hours |
| Observable | Pass | Performance/morale/resignation published per hand |
| Settled/durable | Pass | Training cost posts; skill gain persists on the worker seam |
| Repeatable | Pass | Repeated training is capped by `MAX_WORKER_SKILL` |

Standing-duty sub-trace: `setStandingDuty` accepts only `CareTask` values (`workforce.ts:300-310`); `flower_cut` is not a `CareTask` (`care.ts:22-42`), so rostering a standing cutting duty is `VALIDATION_ERROR` at both tool (`registry/workforce.ts:100-102`) and engine — despite `flower_cut` entries in the skill/specialty maps (`workforce.ts:101,122`), which are dead (and would dereference an undefined `CARE_TASK_SPECS.flower_cut` at :258 if ever reached). SL-09.

Finding: SL-07 (High), SL-09 (Medium).
