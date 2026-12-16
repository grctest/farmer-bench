# Stage 5 - Settlement

Goal: each enterprise's output mints and settles once, shared costs are allocated once, and NAV holds all three asset buckets with no double count.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | per-enterprise status tools and NAV breakdown | committed-artifact |
| Reachable | pass | read-only | committed-artifact |
| Executed | pass | each enterprise has its own once-keyed settlement (energy, biogas, apiary, dairy, greenhouse) | committed-artifact |
| Effective | **partial** | outputs settle once and NAV buckets are distinct (dairy herd, apiary, structures/automation, power), but shared costs are not attributed, so per-enterprise profit cannot be read from the books | source-verified (no allocation) + committed-artifact (NAV buckets) |
| Observable / recoverable | pass | `get_nav_breakdown`, enterprise status reads | committed-artifact |
| Settled / durable | pass | `reconcileNavBreakdown`/`assertNavBreakdownReconciles` keep parts summing to the whole | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`, `#reconcileNavBreakdown`; settlement once keys `energy-settlement:`, `biogas-settlement:`, `power-export-settlement:`.

## Findings

- **TESC-03 (High, economic)** no fixed-seed three-enterprise result; combined profitability over shared costs unproven.
