# Strictly crops-only farmer — agent-readiness v6

**Overall verdict: Partially functional.** The crop loop is strongly wired end-to-end (work-order proposal → activation/queue → scheduler with real qualification/capacity → completion → integer lots → engine quotes → one posting). Gaps are disclosure/observability issues: `scheduleHaulBooking` is a helper presented as a capability, zone behaviour is standard-ruleset-gated without an in-tool signal, and soil-test latency is not a published deadline. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run; prior folder stale). **Recorded settings:** seed 1, `standard` ruleset (with `realism_v1` opt-in for zones), crop-enabled opening scenario, 365-day horizon. No dispatcher/model run (no operator authorization).

**Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Orientation](stage-1-orientation.md) | Fully functional | — |
| 2 | [Acquisition](stage-2-acquisition.md) | Fully functional | — |
| 3 | [Work orders](stage-3-work-orders.md) | Fully functional | — |
| 4 | [Tending](stage-4-tending.md) | Partially functional | CRO-03 |
| 5 | [Harvest and storage](stage-5-harvest-and-storage.md) | Fully functional | — |
| 6 | [Marketing](stage-6-marketing.md) | Partially functional | CRO-02 |
| 7 | [Profit](stage-7-profit.md) | Not verifiable (runtime) | CRO-01, CRO-05 |

## Findings summary (4 active)

| ID | Severity | Finding |
|---|---|---|
| CRO-01 | High | No fixed-seed crops-only margin; reference unprofitable (committed-artifact) |
| CRO-02 | Medium | `scheduleHaulBooking` helper has no tool registration |
| CRO-03 | Medium | Zone behaviour unavailable on standard ruleset without tool-level disclosure |
| CRO-05 | Low | Soil-test 1–3 day latency not published as a deadline |

## Now-fixed / resolved since prior audit
**CRO-04 resolved:** the stale "opportunity slice caps at four and never rotates" finding is fixed in current source. `engine/profit-opportunities.ts#visibleProfitOpportunities` (`:771–806`) now sorts all relevant opportunities by relevance and validates advertised tool references, while `engine/observe.ts#selectObservedOpportunities` (`:618–635`) slices to `MAX_OBSERVED_OPPORTUNITIES = 8` with `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` reserved for sell-side/persona levers (`:67–87`). Also re-confirmed fixed: a proposed planting order no longer consumes seed before a bound work order (checked against current `registry-work-order-planting.ts#createPlantingWorkOrder`).

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
