# Findings and fixes — solo do-it-yourself farmer (current source)

Severity: Critical / High / Medium / Low as defined in the prompt. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only). Each open finding was re-derived from current source.

## SOLO-01 — High — no-hire economics unverified (STILL OPEN)

**Finding (source-verified + committed-artifact).** No fixed-seed no-hire margin is published. `runner/scripted.ts#runScriptedFarmYears` and the published reference are dated mixed-enterprise artifacts unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 no-hire driver with asserted positive NAV and terminal day 365.

**Regression scenarios.** Positive: owner-only run ends with balanced ledger and positive NAV. Negative: injury-driven order cancellation is visible as a quantified NAV loss.

## SOLO-05 — Low — `crewHint` is optional advice but reads as a prerequisite (STILL OPEN)

**Finding (source-verified).** `get_profit_levers`/observation can point at `hire_worker` via `crewHint` (`observe.ts:2883`, `crewStrategyHint`). No `optionalAdvice` flag distinguishes it from a required enabling tool, so a no-hire persona cannot mechanically tell that the hint is optional.

**Fix.** Label `crewHint` entries with `optionalAdvice: true` in `engine/observe.ts#buildObservation`.

**Regression scenarios.** Positive: a no-hire run ignores `crewHint` and still completes. Negative: an owner-capacity rejection names a scope-reduction tool, not `hire_worker`.

## Verified working (no finding; source-verified)

- Owner capacity derived from owner hours + serviceable fleet (`scheduler/capacity.ts:193,368,481`).
- `autoResumeDecision` (`scheduler/carry-over.ts:502`) called from Night scheduler and tools.
- Clock guard chain, sleep clamp and round limits live (`runner/dispatcher.ts`, `runner/phase-controller.ts`, `engine/clock.ts`).
- Owner wellbeing Night passes live (`wellbeing-system.ts:73`, `labor-system.ts`).
- `advance_one_day`, `rest_until_fit` registered (`tools/registry/labor.ts`).
- Capability-map integrity now fails closed (`owner-exposure.ts:149`, SOLO-03 fix).
- Shared sale gates and engine prices (`livestock-sale-gate.ts`, `market-sale-paths.ts`).

## Now-fixed / resolved since prior audit

**SOLO-03 resolved** — `owner-exposure.ts#assertCapabilityToolsRegistered:149` validates registered tool names at the attribution choke. **SOLO-02 resolved** — owner status payload publishes recovery/blocked-capability fields (`wellbeing-system.ts:434,495`). **SOLO-04 resolved** — stale-paused suppression for unavailable owners (`scheduler/index.ts:1900-1929`).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
