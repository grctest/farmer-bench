# Stage 10 — Observation and alerts (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace get_field_status/get_land_auctions/buildObservation notice caps and deadlines.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `observability.ts#get_field_status` (order 1.5, phase '*') publishes soil, soilClass, parcelFeatures, erosion, trafficability and drainage with paging capped at 25 (source-verified).
- `land-auctions.ts#get_land_auctions` (order 106, phase '*') publishes lots with soilClass, features, engine reserve and daysUntilClose (source-verified).
- `observe-views.ts#MAX_OBSERVED_NOTICES=100` and `#NEAR_TERM_DEADLINE_DAYS=3` bound notices/deadlines; buildObservation is live from observe.ts (source-verified).
- Lease notice/renewal alerts and zoneBriefingAlerts (realism_v1) are published into observation (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Status tools | tools/registry/observability.ts:432; land-auctions.ts:117 | source-verified | yes |
| Notice/deadline caps | engine/observe-views.ts:17,20 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace get_field_status/get_land_auctions/buildObservation notice caps and deadlines.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
