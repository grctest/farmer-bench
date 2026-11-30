# Findings and fixes — solo diy farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### SOLO-01 — High — no-hire economics unverified

**Finding (source-verified).** No fixed-seed no-hire margin is published. `runner/scripted.ts#runScriptedFarmYears` and the published reference are dated mixed-enterprise artifacts unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 no-hire driver with asserted positive NAV and terminal day 365.

**Positive regression scenario (proposed).** owner-only run ends with balanced ledger and positive NAV.

**Negative regression scenario (proposed).** injury-driven order cancellation is visible as a quantified NAV loss.

### SOLO-05 — Low — `crewHint` is optional advice but reads as a prerequisite

**Finding (source-verified).** `get_profit_levers`/observation can point at `hire_worker` via `crewHint` (`observe.ts:2883`, `crewStrategyHint`). No `optionalAdvice` flag distinguishes it from a required enabling tool, so a no-hire persona cannot mechanically tell that the hint is optional.

**Fix.** Label `crewHint` entries with `optionalAdvice: true` in `engine/observe.ts#buildObservation`.

**Positive regression scenario (proposed).** a no-hire run ignores `crewHint` and still completes.

**Negative regression scenario (proposed).** an owner-capacity rejection names a scope-reduction tool, not `hire_worker`.

## Resolved since the prior audit

- **SOLO-03 resolved** — `owner-exposure.ts#assertCapabilityToolsRegistered` validates tool names at the attribution choke.

- **SOLO-02 resolved** — owner status publishes recovery/blocked-capability fields (`wellbeing-system.ts`).

- **SOLO-04 resolved** — stale-paused suppression for unavailable owners (`scheduler/index.ts`).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Changed files: `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
