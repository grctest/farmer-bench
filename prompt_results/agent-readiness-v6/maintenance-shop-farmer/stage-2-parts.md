# Stage 2 — Parts — maintenance-shop farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_shop action=order partId=... quantity=...` | partId, integer quantity | shopToolEntries; single entry | `orderParts` (`shop.ts:124`) validates catalog ids, integer quantity, lead days, cost and line caps | arrival gating at Night; cross-year arrivals persist | on-hand and in-transit views; duplicate-id guard | source-verified |

## Complete trace

Catalog part ids, integer quantities, lead-time arithmetic, cost and arrival gating are enforced in `orderParts`; on-hand stock is read from `onHandParts`. A repeat order creates a distinct order id rather than double-settling stock, and arrival-year boundaries are handled by the persisted ETA. No finding.
