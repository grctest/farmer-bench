# Stage 2 — Best and worst owner assignment and working conditions

Verdict: **Partially functional**. High-judgment owner work is real (supervision/verification/direct field binding), fatigue is real, and the certification exemption is real. The advertised `owner_operator` 12-hour cap and 1.5× overtime multiplier are catalog data only with no live consumer.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `activate_work_order` (hand-written schema requires `workOrderId`, `machineId`, `operatorId`; aliases in `tools/input-schema-fallbacks.json`); `start_work_order`; `delegate_work_order` schema `{action, managerId, workerId, workOrderId}`. | `tools/registry-work-order-activation.ts:140-304`; `tools/registry/scheduler.ts:270-278`; `tools/registry/delegation.ts:243-294` | source-verified |
| Registration / availability | Activation phase M/A/E; delegation tools gated on an employed worker; owner-only farm still exposes owner-operated work orders. | `tools/registry.ts:498-517`; `tools/registry/delegation.ts:249-252` | source-verified |
| Handler | Owner operator passes `operatorExists`, availability, fatigue and wellbeing gates; hired hands additionally pass cert/skill gates. | `tools/registry-work-order-activation.ts:150-192`, `:193-265` | source-verified |
| Engine mutation | Work order binds owner string id; scheduler consumes capacity and applies slip/owner factor. | `engine/scheduler/index.ts:460-602` | source-verified |
| Scheduler/Night caller | `operatorQualifiedForOperation` owner branch: `fatigue < 90` plus `isOwnerUnavailable`; `slipForOperator` uses `workOrderSlipRate(wellbeing, hours)`. | `engine/scheduler/index.ts:175-202`, `:239-256` | source-verified |
| Persisted state + invariants | Owner hours accumulate into `extendedSystems.wellbeing.workedHoursToday` per phase; night resets to 0 after clamped advance. | `engine/labor-system.ts:263-311`, `:426-440`; `engine/scenario.ts:514-523` | source-verified |
| Observation / alert | `get_action_capacity` publishes `ownerHoursForState` (budget `SUSTAINABLE_DAILY_HOURS = 10`, used clamped to 24) and `ownerStatusPayload`. | `tools/registry/scheduler.ts:225-264`; `engine/scheduler/capacity.ts:196-208`; `engine/wellbeing-system.ts:12` | source-verified |
| Ledger / NAV settlement | Owner direct work posts no wage; fuel/wear/seed costs still post through scheduler. | `engine/labor-system.ts:708-886`; `engine/scheduler/index.ts:594-602` | source-verified |

## Catalog band reality

`src/farmbench/catalog/data/labour/labour.json:25` declares `owner_operator: {max_hours_per_day: 12, overtime_multiplier: 1.5}`. `catalog/schemas.ts:412-418` types it and `catalog/labour.ts:50-59` validates bounds, but a full-source search finds **no read** of `max_hours_per_day` or `overtime_multiplier` outside schema/validation. `updateWorkerDay`'s 1.5 multiplier is hard-coded for hired workers (`engine/labor-system.ts:736-740`), not sourced from the catalog. Owner hours are clamped at **24** in the night wellbeing advance (`engine/labor-system.ts:307`, `:327`), and scheduler exhaustion is gated at fatigue ≥ 90 (`engine/scheduler/index.ts:485-496`), not at 12 hours.

## Gate assessment

- **Exposed / Reachable / Executed** — pass for owner-operated work orders and hired-crew fallback.
- **Effective** — partial: fatigue/slip/capacity changes are real; the 12 h cap and overtime band are inert.
- **Observable / recoverable** — pass via `get_action_capacity` and `get_owner_status`; rejection codes `OPERATOR_EXHAUSTED`, `NO_OPERATOR`, `CAPACITY_EXCEEDED` are specific.
- **Settled / durable** — pass for zero owner wage; no owner overtime expense exists to settle.
- **Repeatable / economical** — not probed.

Findings: **FO-02** (High, dead owner_operator band), **FO-05** (Medium, observation).
