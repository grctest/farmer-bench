# Stage 11 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day year be reconciled zone by zone (four graded bunch cuts, per-zone labour/cutter cost, cooler/grading cost, field margin and NAV) and repeated to prove counters, lot ids, grades and rotation memory persist?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | - |
| Effective | Not verifiable | - |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence Matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone lots, grades, counters and NAV are persisted state | `src/farmbench/engine/crop-zones.ts#harvestZone` (1395-1430); `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (20-73) | source-verified | confirmed |
| Cut labour posts per zone and per cut | `src/farmbench/engine/crop-zone-commit.ts#postFlowerCutLabour` (695-745) | source-verified | confirmed |
| Cooler cost and margin are aggregated by the flower enterprise reader | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` (160-270) | source-verified | confirmed |
| Invariants bound the cut counter and zone structure | `src/farmbench/engine/state/invariants.ts` (1063-1070); `invariants-advanced-systems.ts` (228-262) | source-verified | confirmed |
| Profit is not established: no fixed-seed run was executed | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, one flower field, 2-6 zones, four cuts per zone, compare bunch revenue (per grade) against cut labour, cooler and grading costs and the zone NAV, then repeat a second season. Source shows the pieces and their persistence; no runtime evidence was produced.

## Gaps

- Runtime **not re-probed**. Technical support is source-established except FFZ-01/FFZ-02/FFZ-03; economics are unproven.
