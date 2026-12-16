# Stage 1 - Orientation (field status, variety ranking, market offers)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_variety_ranking`, `get_market_offers` each registered once in `observeToolEntries`. |
| Reachable | pass | Read-only, phase `*`. |
| Executed | pass | `get_variety_ranking` resolves crop aliases and an optional `fieldId`; unknown field returns `UNKNOWN_ID`. |
| Effective | pass | Soil class, compaction, lime status, water and history come from persisted field state; destination prices come from the separate offers tool. |
| Observable / recoverable | pass | Assumptions block publishes remaining GDD, frost risk, field, soil class and whether catalog varieties were included. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Registration: `observeToolEntries`.
- Handler: `get_variety_ranking` (`observe.ts:1586`).
- Engine reads: `rankVarietiesCanonical`, `soilClassYieldMultiplier`.
- Night caller: n/a.
- Persisted state: none written.
- Observation/alert: ranking payload.
- Ledger/NAV: none.
- Exact symbols: `rankVarietiesCanonical`, `soilClassYieldMultiplier`.

## Notes

No defect found.
