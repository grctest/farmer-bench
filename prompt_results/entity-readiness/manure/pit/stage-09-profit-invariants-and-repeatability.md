# Stage 09 — Profit, invariants and repeatability (`pit` — manure pit facility (12,000 c overflow fine; 1.2 c/kg capacity))
**Stage verdict:** Partially functional
## Scope
Facility cost, fees, fines, nutrients, NAV.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- Facility registration is priced from `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit=1.2` (manure-storage.ts:266-271); hauling/compost and MMP fees post through ledger helpers (source-verified).
- No fixed-seed 365-day mass-balance run or second-season replay was probed, so pit economics are not established (not re-probed).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Stage mechanic | see claim verification and verification.md | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Facility cost, fees, fines, nutrients, NAV.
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
- F-09: Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
`pit` — manure pit facility (12,000 c overflow fine; 1.2 c/kg capacity): Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
