# Honey farmer (apiary only) — agent-readiness v6

**Overall verdict: Partially functional.** The apiary loop has one `manage_bees` registration, live colony/pollination/oversupply helpers, calibrated Varroa/bloom/winter economics, an Evening lot-minting harvest with withdrawal/capacity/contract gates, and sale blocks at every outlet. Gaps remain in distinguishing advisory extraction from lot-minting harvest and in dedicated grade/standing readouts. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run; prior folder stale). **Recorded settings:** seed 1, `standard` ruleset, apiary-enabled opening scenario, 365-day horizon. No dispatcher/model run.

**Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Orientation](stage-1-orientation.md) | Fully functional | — |
| 2 | [Establishment](stage-2-establishment.md) | Fully functional | HNY-04 (resolved) |
| 3 | [Colony management](stage-3-colony-management.md) | Fully functional | — |
| 4 | [Pollination](stage-4-pollination.md) | Fully functional | HNY-05 (resolved) |
| 5 | [Harvest](stage-5-harvest.md) | Partially functional | HNY-02, HNY-03 |
| 6 | [Sale and profit](stage-6-sale-and-profit.md) | Not verifiable (runtime) | HNY-01 |

## Findings summary (3 active)

| ID | Severity | Finding |
|---|---|---|
| HNY-01 | High | No fixed-seed apiary-only margin; reference unprofitable (committed-artifact) |
| HNY-02 | Medium | Advisory `extraction` not distinguished from lot-minting `harvest` |
| HNY-03 | Low | Grade/standing lack dedicated apiary status aliases (caller overrides now echoed) |

## Now-fixed / resolved since prior audit
- **HNY-04 resolved:** apiary capacity/ceiling is now projected — `tools/livestock/registry-livestock-bees.ts:87` publishes `choreCapacityBound` and `:173` publishes `maxColonies` from catalog rules.
- **HNY-05 resolved:** `tools/livestock/registry-apiary-contracts.ts#inspect_contracts` (`:227–232`) now returns raw contract objects, which include `settlementKind` (`engine/bees.ts:304,1525,1556`) and are invariant-checked (`state/invariants-livestock.ts:543,571`).

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
