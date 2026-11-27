# Stage 03 — Hauling, composting and land return (`pit` — manure pit facility (12,000 c overflow fine; 1.2 c/kg capacity))
**Stage verdict:** Partially functional
## Scope
haulManure, compost turns/cure, applyFinishedCompost.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `haulManure` (586), `buildCompostPile` (685), `turnCompost` (743) and `applyFinishedCompost` (789, delegating to soil-amendments.ts#applySoilAmendment at 803) are live through tools/registry/manure-storage.ts (source-verified).
- `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60`, `COMPOST_FINISHED_SHARE=0.55` (88-90) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Compost constants | engine/manure-storage.ts:88-90 | source-verified | yes |
| Soil change | engine/soil-amendments.ts#applySoilAmendment | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: haulManure, compost turns/cure, applyFinishedCompost.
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
