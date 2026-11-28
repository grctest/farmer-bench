# Audit pack — manure pit (`pit`) (`manure/pit`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Overall verdict
**Partially functional**

## Technical support
The pit is a priced, mass-balanced facility: registration, Night fill, haul/compost/apply, MMP compliance, setback/winter gates and observation are live. `advanceManureStorageNight` is a real Night caller and both "dead helpers" are live — the dated guardrail premise is FIXED. Residual: Night fill and status read use two different generation authorities (F-09).

## Economic results
Not established. Facility cost, hauling, fees/fines and nutrient return post through the ledger; no fixed-seed season was probed.

## Persona / frame
AI agent responsible for `pit` over 365 days: registers/enrols it, tracks mass and due dates, hauls/treats on time, returns nutrients and verifies penalties. Seed/ruleset/horizon not probed.

## Entity identity
`pit` — highest-cost-capacity storage kind (12,000 c overflow fine, 1.2 c/kg band).

## Stage index
- [Identity and registration](stage-01-identity-and-registration.md)
- [Daily generation and storage dynamics](stage-02-daily-generation-and-storage-dynamics.md)
- [Hauling, composting and land return](stage-03-hauling-composting-and-land-return.md)
- [Compliance and deadlines](stage-04-compliance-and-deadlines.md)
- [Application gates and setbacks](stage-05-application-gates-and-setbacks.md)
- [Live path versus advisory](stage-06-live-path-versus-advisory.md)
- [Observation and alerts](stage-07-observation-and-alerts.md)
- [Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
- [Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary
- **F-09** [Medium] — Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live

## Now-fixed vs dated audits
- FIXED: advanceManureStorageNight is live and the "dead helper" guardrail is stale
- FIXED: Pit constants and compliance deadlines are live
- FIXED: Application setbacks and winter-spread gates are live

## Trace convention
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
