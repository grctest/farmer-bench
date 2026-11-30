# Findings and fixes — irrigation-winterisation farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read and `[committed-artifact]` for declared reference artifacts. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Stale profitability prose and untyped `burstUntilDay` are resolved; deterministic Night burst and priced close-out remain live. Five findings remain (2 medium, 3 low): `servicePivot` does not winterise and there is no paired priced lens.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | `servicePivot` is not a winterisation action | `[source-verified]` | `engine/water-operations.ts#servicePivot:504-538`; `engine/water-rights.ts#createWinteriseIrrigationWorkOrder` |
| F2 | MEDIUM | No direct winterisation counterfactual | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:983-987` |
| F3 | LOW | Duplicated cold-snap predicate | `[source-verified]` | `engine/agronomy-field-weather.ts:222`; `engine/observe-views.ts:1048` |
| F4 | LOW | Untyped burst cost marker in tool result | `[source-verified]` | `tools/registry/infrastructure.ts:580-582`; `state/field-state.ts:271` |
| F5 | LOW | No wait-out guidance on repair | `[source-verified]` | `tools/registry/infrastructure.ts:542-636` |

### F1 — MEDIUM — `servicePivot` does not winterise

`servicePivot` charges `PIVOT_SERVICE_COST_CENTS` and raises `pivotUniformityPct` but never writes `winterisedYearIndex`/`winterisedDay`; an agent following the prompt's "close-out = servicePivot" pays for uniformity and still bursts. The real path is `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` → `applyWinteriseCompletion`.
**Fix:** add a `winterise` action to `waterOpsToolEntries` delegating to `createWinteriseIrrigationWorkOrder`, or state in the `manage_water_ops` description that `servicePivot` does not winterise.
**Regression scenarios:** positive — an agent calling the winterise action avoids the cold-snap burst; negative — service spend leaves the pivot un-winterised.

### F2 — MEDIUM — No paired priced lens

`lifecycle-drivers-environmental.ts:983-987` publishes id `irrigation-winterisation-farmer` as a `soilLens` on soil water/N, not on burst cost or the outage, so the arms do not price the mechanic under audit.
**Fix:** register a priced lens whose careful arm calls `winterise_irrigation` and whose neglect arm forces an overdue cold-snap Night, reading NAV/cash; keep the soil proxy as secondary evidence.
**Regression scenarios:** positive — careful winterisation yields higher NAV after a cold snap; negative — only a soil-water delta is published.

### F3 — LOW — Duplicated cold-snap predicate

`agronomy-field-weather.ts` uses `frost || localWeather.tMinC < 0`; `observe-views.ts` reimplements `input.frostActive || forecastMinC < 0` for `freezeRiskTonight`. Divergence could show "safe" in status while the Night burst still fires.
**Fix:** export `winterisationColdSnap(frost, tMinC)` from `water-rights.ts` and call it from both.
**Regression scenarios:** positive — status and Night agree on freeze risk; negative — status says safe while a burst posts.

### F4 — LOW — Untyped burst cost marker

`burstUntilDay` is typed on field state, resolving half the prior finding; `burstCostPosted` is still read via a local cast in `tools/registry/infrastructure.ts:580-582`.
**Fix:** add `burstCostPosted?: boolean` to the typed field state and remove the cast.
**Regression scenarios:** positive — the tool reads the marker from typed state; negative — a cast can silently misread.

### F5 — LOW — No wait-out guidance on repair

`repair_burst_pipe` reads `burstUntilDay` internally but its OK result returns only `fieldId`, `repairCostCents`, `settledFrom`, `chargePosted`, `enablingTool` — no `burstUntilDay` or days remaining, even when the burst has already expired.
**Fix:** add `burstUntilDay` and `daysRemaining` to the result data.
**Regression scenarios:** positive — the agent knows whether to wait out an expired burst; negative — it may pay to repair too early.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Stale profitability prose | RESOLVED `[committed-artifact]` | `lat.md/agent-readiness.md` states all seeds are unprofitable, matching the reference baseline; the old positive-cent claim is absent |
| Untyped `burstUntilDay` | RESOLVED `[source-verified]` | `burstUntilDay` declared on typed field state (`state/field-state.ts:271`); residual `burstCostPosted` cast retained as F4 |

## Evidence chain (no fix needed)

Deadline/status (`water-rights.ts#winterisationStatus`), priced close-out with a no-machine path (`createWinteriseIrrigationWorkOrder`), deterministic Night burst (`agronomy-field-weather.ts`), stamped lock, ledger settlement (`agronomy-charges.ts#settleAgronomyCharges`), physical irrigation gates (`water-rights.ts`), repair (`infrastructure.ts`) and observation. No live provider or full suite was run.
