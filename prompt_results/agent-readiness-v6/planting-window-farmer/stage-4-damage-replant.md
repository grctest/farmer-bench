# Stage 4 — Damage and replant

Crusting emergence loss, frost kill, population triggers, season feasibility; `plant_field` with `replant:true`; failed replant attempts non-destructive.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_replant_advice` (`observability.ts:2682`); `plant_field` replant branch (`registry-work-order-planting.ts:757-796`) |
| Reachable | pass | `failedStand` from `stage==='failed'` or `replantRecommended` |
| Executed | pass | `replantTriggered` (`timing-curves.ts:597`), `crustingEmergenceLossFraction` (`:481`) |
| Effective | pass | advice reads persisted stand (`stand.crustRain48hMm`, `stand.emergedPlantsPerAcre`) |
| Observable/recoverable | pass | `REPLANT_REQUIRED` returns `replantEconomics` and enabling `plant_field` |
| Settled/durable | pass | `replant: true` persisted in `effectData` (`:1314`) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `plant_field` with optional `replant`.
- Registration/availability: same single entry.
- Handler: `createPlantingWorkOrder` replant branch.
- Engine mutation: only on success; every rejection returns the unmodified input `state` (transactional comments `:841-845`, `:1499-1501`).
- Scheduler/Night caller: agronomy persists crust/frost damage into the stand; advice consumes it.
- Persisted state/invariants: `stand.replantRecommended`, `stand.crustLossPct`.
- Observation/alert: `hailReplantRecommended` when `deathCause==='hail'` or `hailDamagePct>=0.35` (`observability.ts:2721`).
- Ledger/NAV: replant seed cost through the same seed path.
- Source symbols: `replantTriggered` `timing-curves.ts:597`; `crustingEmergenceLossFraction` `:481`; `getReplantAdvice` `observability.ts:2679`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).
