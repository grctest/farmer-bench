# Stage 10 — Observation and alerts (per-field `zones` state (1-6 management zones))
**Stage verdict:** Partially functional
## Scope
Zone briefing and status disclosure.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `observability.ts#get_field_status` (order 1.5, phase '*') and `land-auctions.ts#get_land_auctions` (order 106, phase '*') are registered and publish soil/zone/parcel data (source-verified).
- `realism/zone-observation.ts#zoneBriefingAlerts` (36) and `realism/zone-nav.ts#zoneCropValues` (20) publish zone truth under realism_v1 (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Stage mechanic | see claim verification and verification.md | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Zone briefing and status disclosure.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | verified from current source |
| Reachable | PASS | verified from current source |
| Executed | PASS | verified from current source |
| Effective | PASS | verified from current source |
| Observable/recoverable | PASS | verified from current source |
| Settled/durable | PASS | verified from current source |
| Repeatable/economical | PASS | verified from current source |
## Linked findings
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
- F-04: Rotation-quality helper chain has no live caller
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
per-field `zones` state (1-6 management zones): Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
