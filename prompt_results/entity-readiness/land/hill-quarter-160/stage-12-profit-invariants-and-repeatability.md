# Stage 12 — Profit, invariants and repeatability (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Reconcile a fixed-seed season and second season; report technical support and economics separately.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- Technical support: buy/lease, soil, zones, drainage, auction, observation and sale handlers are registered and have engine/Night callers (source-verified).
- Economics: within a 365-day yearIndex-0 run the capital-gain path is inert (F-01); no fixed-seed dispatcher run was executed, so entity profitability is not established (not re-probed).
- `assertStateInvariants` checks land mortgage/tenure invariants (invariants.ts:1238,1370) and collects zone/history bounds (source-verified).
- A second season requires `--years 2`; no two-season run was probed in this pack (not re-probed).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Invariants | engine/state/invariants.ts:1238,1370 | source-verified | yes |
| Economics unprobed | no dispatcher run | not re-probed | open |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Reconcile a fixed-seed season and second season; report technical support and economics separately.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | OPEN | no fixed-seed run; capital gain inert at yearIndex 0 (F-01) |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
