# Greenhouse / protected high-value crop farmer — agent-readiness v6

**Overall verdict: Partially functional.** The protected-cultivation tree is wired end-to-end (structure/climate/transplant tools with live Night callers, frost/yield factors reaching agronomy, source-lot-consuming graded lots, engine-quoted specialty channels). Gaps are observability and symbol-ownership drift: sticky-card advisories are only partly labelled, postharvest capacity/provenance is under-projected, transplant expiry is only in alerts, and `advanceProtectedNight` has a different Night owner than the prompt cites. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run; prior folder stale). **Recorded settings:** seed 1, `standard` ruleset, crop-enabled opening scenario with protected structure, 365-day horizon. No dispatcher/model run.

**Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Orientation](stage-1-orientation.md) | Fully functional | GRH-03 (partial) |
| 2 | [Capital and setup](stage-2-capital-and-setup.md) | Partially functional | GRH-02 |
| 3 | [Transplants](stage-3-transplants.md) | Partially functional | GRH-05 (partial) |
| 4 | [Planting and tending](stage-4-planting-and-tending.md) | Partially functional | GRH-03 |
| 5 | [Harvest and postharvest](stage-5-harvest-and-postharvest.md) | Partially functional | GRH-04 |
| 6 | [Sale and profit](stage-6-sale-and-profit.md) | Not verifiable (runtime) | GRH-01 |

## Findings summary (5 active)

| ID | Severity | Finding |
|---|---|---|
| GRH-01 | High | No fixed-seed protected-cultivation margin; reference unprofitable (committed-artifact) |
| GRH-02 | Low | `advanceProtectedNight` Night owner differs from cited symbol (drift, not dead code) |
| GRH-03 | Low | Sticky-card rows not labelled advisory (state disease factor now projected) |
| GRH-04 | Medium | Postharvest capacity/source-lot provenance under-observed |
| GRH-05 | Low | Transplant expiry not projected in field status (alerts now exist) |

## Now-fixed / resolved since prior audit
- **GRH-03 partial:** `engine/observe-views.ts:1941–1951` now publishes `stickyCount` alongside state-derived `diseaseFactor` (`greenhouseDiseaseFactor`) and an enabling tool. The advisory label is still missing, so the finding is downgraded to Low rather than removed.
- **GRH-05 partial:** `tools/registry/greenhouse.ts:227` now publishes `transplantAlerts(state)` from `engine/transplants.ts`, closing the "no alerts at all" half; `get_field_status` still lacks `expiryDay`/`cellsRemaining`/`compatibleCrops`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
