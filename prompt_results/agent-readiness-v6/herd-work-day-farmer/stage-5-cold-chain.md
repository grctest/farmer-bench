# Stage 5 - Cold chain (fridge, vaccine efficacy, power)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | No `manage_fridge` action exists; the chain is read through `manage_herd_work action=status`, `get_herd_status` and power status. |
| Reachable | pass | Runs at Night via `src/farmbench/engine/labor-system.ts#createLaborSystem` -> `advanceHerdWorkNight`. |
| Executed | pass | `advanceHerdWorkNight` warms the fridge when power is unavailable and materializes the seam on first outage.
| Effective | pass | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` decays 0.1 per excursion and is consumed by vaccination outcomes in `husbandry_task task=vaccinate` and `run_herd_diagnostic kind=vaccinate`.
| Observable / recoverable | pass | Fridge excursion alert; power recovery (grid or generator) returns temperature to target. |
| Settled / durable | pass | Excursion count persists.
| Repeatable / economical | pass | Owner-only Night path.

## Trace

- Reads: `manage_herd_work action=status`, `get_herd_status`, `get_power_status`.
- Night caller: `createLaborSystem`.
- Engine: `advanceHerdWorkNight`, `vaccineEfficacy`, `powerAvailable`.
- Persisted state: `herdWork.fridgeTempC`, `fridgeExcursions`.
- Observation/alert: `herdwork:fridge`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found; recovery is "restore power", not a fridge-specific tool.
