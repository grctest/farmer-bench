# Stage 4 — Alerts and windows

**Verdict:** Partially functional. Readiness/expiry alerts are published with a 3-day lead, but they carry no `requires`/`enablingTool`, and the expiry/nursery rejections name no next action (F102-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Alert source | `src/farmbench/engine/transplants.ts#transplantAlerts:261-287` (3-day lead, expired flag) | source-verified | pass |
| Alert shape | Only `id`/`kind`/`message`/`severity` — no `requires` or `enablingTool` | source-verified | **F102-02** |
| Rejection data | `raiseTransplants` `TRANSPLANT_REQUIRES_NURSERY`; `useTransplantBatch` `TRANSPLANT_NOT_READY`/`TRANSPLANT_EXPIRED` carry no next-step hint | source-verified | **F102-02** |
| Greenhouse projection | `src/farmbench/tools/registry/greenhouse.ts:227` mirrors the same fields | source-verified | **F102-02** |

## Complete trace

- **Exposed / reachable / executed:** alerts derive from persisted batches and the clock; no caller input.
- **Effective:** the agent is told a batch is ready/past window but not which tool to call next; `noticeEnablingTool` (`observe-alerts.ts:2318`) has no transplant code.
- **Observable/recoverable:** messages disclose days remaining; rejections are non-destructive but do not name the enabling tool (`build_greenhouse`, `plant_transplants`).
- **Settled/durable:** alerts are derived, not persisted; snapshots stay comparable.
- **Repeatable/economical:** a missed window fails safely with unchanged state; recovery friction is F102-02.
- **Finding links:** F102-02, F102-03.
