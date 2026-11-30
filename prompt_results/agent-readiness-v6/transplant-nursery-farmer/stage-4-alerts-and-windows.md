# Stage 4 — Alerts and windows

**Verdict:** Partially functional. Readiness/expiry alerts are published with a 3-day lead, but they carry no `requires`/`enablingTool`, and the expiry/nursery rejections name no next action (F102-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Alert source | `src/farmbench/engine/transplants.ts#transplantAlerts:261-287` (3-day lead, expired flag) | source-verified | pass |
| Alert shape | Only `id`/`kind`/`message`/`severity` — no `requires`/`enablingTool` | source-verified | **F102-02** |
| Rejection data | `TRANSPLANT_REQUIRES_NURSERY`, `TRANSPLANT_NOT_READY`, `TRANSPLANT_EXPIRED` carry no next-step hint | source-verified | **F102-02** |
| Greenhouse projection | `src/farmbench/tools/registry/greenhouse.ts` mirrors same fields | source-verified | **F102-02** |

## Complete trace

- **Exposed / reachable / executed:** alerts derive from persisted batches and clock; no caller input.
- **Effective:** agent told a batch is ready/past window but not which tool to call; `noticeEnablingTool` has no transplant code.
- **Observable/recoverable:** messages disclose days remaining; rejections non-destructive but do not name enabling tools (`build_greenhouse`, `plant_transplants`).
- **Settled/durable:** alerts derived, not persisted; snapshots comparable.
- **Repeatable/economical:** missed window fails safely with unchanged state; recovery friction is F102-02.
- **Finding links:** F102-02, F102-03.

## Renewal (current source)

Renewed 2026-11-30: F102-02 open — alerts carry no enabling tool; ids reuse array length. Current symbols: `createPlantingWorkOrder`, `transplantWeatherFactor`, `TransplantBatchState` (no health field), `transplantAlerts`. Historical stage analysis above is retained.
