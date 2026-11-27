# Audit pack — manure pit (`pit`)
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Overall verdict

**Partially functional**
## Technical support

Pit registration, nightly mass balance with overflow fine, hauling/compost/land return, MMP deadlines, setbacks and observation are live. The prompt's guardrail about dead `manureStorageSafe`/`manureReconciliation` is contradicted by current source (F-09); the residual issue is dual generation authority.
## Economic results

Not established. Facility cost, MMP fees and overflow fines post to the ledger, but no fixed-seed 365-day mass-balance run was probed.
## Persona / frame

AI agent responsible for `pit` over a 365-day season: register/enrol, track mass and due dates, haul/treat on time, return nutrients, verify fines and costs. Seed not probed.
## Entity identity

`pit` — manure pit facility (12,000 c overflow fine; 1.2 c/kg capacity)
## Stage index
- [Stage 01 — Identity and registration](stage-01-identity-and-registration.md)
- [Stage 02 — Daily generation and storage dynamics](stage-02-daily-generation-and-storage-dynamics.md)
- [Stage 03 — Hauling, composting and land return](stage-03-hauling-composting-and-land-return.md)
- [Stage 04 — Compliance and deadlines](stage-04-compliance-and-deadlines.md)
- [Stage 05 — Application gates and setbacks](stage-05-application-gates-and-setbacks.md)
- [Stage 06 — Live path versus advisory](stage-06-live-path-versus-advisory.md)
- [Stage 07 — Observation and alerts](stage-07-observation-and-alerts.md)
- [Stage 08 — Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
- [Stage 09 — Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)- [verification.md](verification.md)
## Findings summary
- **F-09** [Medium] — Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live
- **F-10** [Low] — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves

## Trace convention

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
