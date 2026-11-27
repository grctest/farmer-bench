# Stage 4 — Alerts and windows

Verdict: **Partially functional** (alerts fire, but no next enabling tool or graded recovery hint).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `transplantAlerts` projected by `get_postharvest_status`/greenhouse status (`tools/registry/greenhouse.ts:227`) (source-verified) |
| Reachable | Pass | Alerts appear from 3 days before ready through expiry (source-verified) |
| Executed | Pass | `transplantAlerts` filters batches by absolute day and emits ready/expired messages (source-verified) |
| Effective | Partial | Severity is `low`/`high` only; no `requires`/`enablingTool`, and greenhouse status projects only `id`, `message`, `severity` (source-verified) |
| Observable/recoverable | Partial | Expiry/missed window returns `TRANSPLANT_EXPIRED` with no enabling tool/discarded-batch recovery path (source-verified) |
| Settled/durable | Pass | Batches persist in `extendedSystems.transplants.batches` (source-verified) |
| Repeatable/economical | Pass | A missing window fails non-destructively: state is unchanged on `TRANSPLANT_EXPIRED` (source-verified) |

## Trace

`transplantAlerts` (`engine/transplants.ts:245`) returns objects with exactly `id`, `kind`, `message`, `severity` — unlike `apiaryAlerts` (`bees.ts:728`), which carries `requires` and `enablingTool`. `tools/registry/greenhouse.ts:227` projects those three fields only. `raiseTransplants` returns `TRANSPLANT_REQUIRES_NURSERY` with no `enablingTool` (e.g. `build_greenhouse`/`build_postharvest_line` for a nursery). `useTransplantBatch` returns `TRANSPLANT_NOT_READY`/`TRANSPLANT_EXPIRED` without a next-step hint. Finding **F102-02 (Medium)** and part of **F102-03 (Low)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
