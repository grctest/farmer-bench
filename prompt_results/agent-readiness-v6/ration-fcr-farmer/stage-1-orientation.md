# Stage 1 - Orientation (herd status, reserves, winter ration)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_herd_status`, `manage_livestock {action:'inspect'|'reserves'|'growth_curve'}`, `get_winter_ration` are each registered once. |
| Reachable | pass | Read-only, phase `*` (manage_livestock actions `M/A/E`). |
| Executed | pass | Handlers read persisted feed/water reserves, condition and weight. |
| Effective | pass | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` and `#reserveQualityReport` derive cover from state; shortage rows name the feeding/water action. |
| Observable / recoverable | pass | Status lists reserve tiers and enabling tools. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools: `get_herd_status`, `manage_livestock inspect/reserves/growth_curve`, `get_winter_ration`.
- Registration: livestock registry, `observeToolEntries`.
- Engine reads: `reserveCoverageDays`, `reserveQualityReport`, `thermalBandsForDay`.
- Night caller: n/a.
- Persisted state: herd reserves/condition/weight.
- Observation/alert: herd decision projection.
- Ledger/NAV: none.
- Exact symbols: `reserveCoverageDays`, `reserveQualityReport`, `thermalBandsForDay`.

## Notes

No defect found.
