# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

Prompt section 3.10.

Evidence class: **source-verified**.

## Evidence matrix

| Mode | Behaviour | Symbol | Evidence |
|---|---|---|---|
| No-show | `noShowProbFor` reads seam `noShowProb` (or 1 − reliability); `rollTaskAttendance` folds it for chore bindings. The milking `collect` has **no** attendance roll — a named milker is assumed present; an unbound crew falls back to `W-owner` | `engine/task-assignments.ts#noShowProbFor`; `registry-livestock.ts#collectLivestock` | source-verified |
| Injury | `rollInjury` (≥6 h) → worker removed by `workerAvailable`; `WORKER_UNAVAILABLE` with `rest_worker`; replacement available | `engine/labor-system.ts#rollInjury`; `registry-livestock.ts#collectLivestock` | source-verified |
| Quit | Night lottery with `resignationRisk`, notice `WORKER_QUIT`, `employed=false`; ready list shrinks; fallback to owner or a new hire | `engine/labor-system.ts` | source-verified |
| Fatigued (fatigue ≥ 90) | `WORKER_UNAVAILABLE` with `rest_worker`; caller `workerAvailable` ignored | `registry-livestock.ts#collectLivestock` | committed-artifact test MK-03 |
| Failed review | no milking review exists (MILK-03) | `engine/delegation.ts#verifyTask` | source-verified |
| Missing specialty | `SPECIALTY_REQUIRED`, `milkingQueued: true`, no wage, no lot | `registry-livestock.ts#queuedMilkingRejection` | committed-artifact test MK-01 |
| Missed milking | Night counts it; next-day yield ×0.85 per session; mastitis risk; only when a scheduled session is genuinely skipped | `engine/livestock-tick.ts` | source-verified |
| High tank temperature | `milkAndBlock` `TEMPERATURE` → `COOLER_FAILURE`; quality/tank alert | `registry-livestock.ts`; `engine/observe-alerts.ts` | source-verified |
| Mastitis flare | `milkAndBlock` `SCC` → `SCC_DUMPED` (bucket dumped, no lot); `mastitis` health outcome | `registry-livestock.ts#collectLivestock` | source-verified |
| Withdrawal violation | `WITHDRAWAL_BLOCKED` before inventory; no cash | `registry-livestock.ts#collectLivestock` | source-verified |
| Antibiotic screen | `ANTIBIOTIC_SCREEN_POSITIVE` at collect and at sale; caller false flag ignored | `registry-livestock.ts`; committed test MK-08 | committed-artifact |
| Sub-skill assignment | `SKILL_TOO_LOW` at assignment; `INSUFFICIENT_SKILL` at chore; `operatorQualifiedForOperation` false | `engine/workforce.ts#setWorkerSpecialty` | source-verified |
| Double wage | `milkingWagePaidOrdinal` prevents double-post | `registry-livestock.ts#collectLivestock` | source-verified |
| Crash / money mint | no throw path for caller values; every rejection returns state; SCC/withdrawal paths never post to cash | `registry-livestock.ts#collectLivestock` | source-verified |

## Findings

- **MILK-06 (Medium):** `milkingQueued` is a flag with no consumer/alert; a
  blocked milking is not re-queued anywhere.
- **MILK-03 (Medium):** no "failed review" mode exists for milking.

## Stage verdict

**Fail-safe** (no money mint, no crash); the queued flag is inert.
