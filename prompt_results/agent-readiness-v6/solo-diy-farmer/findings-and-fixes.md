# Findings and fixes — solo do-it-yourself farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only).

## SOLO-01 — High — no-hire economics unverified

**Finding (source-verified + committed-artifact).** No fixed-seed no-hire margin is published. `src/farmbench/runner/scripted.ts#runScriptedFarmYears` and the published reference are dated mixed-enterprise artifacts unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 no-hire driver with asserted positive NAV and terminal day 365.

**Regression scenarios.** Positive: owner-only run ends with balanced ledger and positive NAV. Negative: injury-driven order cancellation is visible as a quantified NAV loss.

## SOLO-03 — Medium — owner capability map is a static registry-name table outside the dispatcher

**Finding (source-verified).** `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS` (`:137`) maps tool names to owner capabilities; `#appendOwnerExposure`/`#consumeOwnerExposure` attribute hazardous calls. A newly registered hazardous tool without a map entry is un-attributed, and a renamed tool is silently unblocked. The integrity helper `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` exists but is not applied to this map.

**Fix.** Add a registry-name integrity check at tool-registry install time using `validateRegisteredToolReference`/`registeredToolNames`, failing closed on unknown or renamed hazardous tools.

**Regression scenarios.** Positive: every hazardous tool name resolves in the capability map. Negative: an unknown tool name fails a static gate rather than silently bypassing injury blocks.

## SOLO-05 — Low — `crewHint` is optional advice but reads as a prerequisite

**Finding (source-verified).** `get_profit_levers`/observation can point at `hire_worker`, which is out of persona. No `optionalAdvice` flag distinguishes it from a required enabling tool.

**Fix.** Label `crewHint` entries with `optionalAdvice: true` in `engine/observe.ts#buildObservation`.

**Regression scenarios.** Positive: a no-hire run ignores `crewHint` and still completes. Negative: an owner-capacity rejection names a scope-reduction tool, not `hire_worker`.

## Verified working (no finding; source-verified)
- Owner capacity derived from owner hours + serviceable fleet (`scheduler/capacity.ts#capacityResourcesForState`, `#ownerHoursForState`, `#schedulableCrewSlots`).
- `autoResumeDecision` called from Night scheduler and tools (`scheduler/index.ts`, `tools/registry/scheduler.ts`).
- Clock guard chain, sleep clamp and round limits live (`runner/dispatcher.ts`, `runner/phase-controller.ts`).
- Owner wellbeing Night passes live (`labor-system.ts`).
- `advance_one_day`, `rest_until_fit` registered (`tools/registry/labor.ts`).
- Shared sale gates and engine prices (`livestock-sale-gate.ts`, `market-sale-paths.ts`).

## Now-fixed / resolved since prior audit
- **SOLO-02 resolved:** `engine/wellbeing-system.ts#ownerStatusPayload` (`:434–492`) now publishes `recoveryDaysRemaining`, `condition`, `blockedCapabilities`, `severity`, `cause` and `capacityMultiplier`; `ownerRecoveryGuidance` (`:494–511`) publishes `expectedRecoveryDay` and no-hire alternatives; `engine/observe.ts:2724` consumes the payload.
- **SOLO-04 resolved:** `engine/scheduler/index.ts:1881–1904` suppresses stale-paused auto-cancel when `ownerPaused && ownerUnavailable`, so injury/weather pauses survive owner rest; genuinely stale orders still cancel with a `STALE_PAUSED_ORDER` notice.

## Evidence limits
All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
