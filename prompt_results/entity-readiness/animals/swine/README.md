# Swine entity readiness audit - index

**Entity:** `swine` (Swine), FarmBench `realism_v1`.
**Overall verdict: Partially functional.**
**Technical result:** partially functional - core purchase, ration, breeding,
grading, sale-gate, manure and invariant mechanics exist, but stage roles are
dead, the swine guide is dairy-only, a vet visit clears a reportable standstill,
and swine has no forward heat alert.
**Economic result:** negative for buy-to-finish (about -22,218 cents/head before
labour) and approximately break-even for a one-farrow sow-piglet year (about
-615 cents before labour) on source arithmetic. The only clearly positive swine
path in source is the aggregate-weight `process_livestock` mint (SW-18), which is
a valuation defect, not a legitimate return. No fixed-seed run was executed, so
neither profitability nor a terminal 365-day state is claimed.

## Finding counts

| Severity | Open | Closed in this pass |
|---|---|---|
| Critical | 1 (SW-18) | 0 |
| High | 3 (SW-05, SW-06, SW-07) | 0 |
| Medium | 6 (SW-02, SW-08, SW-10, SW-11, SW-12, SW-16) | 0 |
| Low | 5 (SW-09, SW-13, SW-14, SW-15, SW-17) | 0 |
| Resolved (verified current source) | - | 3 (SW-01, SW-03, SW-04) |

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](stage-01-identity-acquisition.md) | Partially functional |
| 2 | [Housing and siting](stage-02-housing-siting.md) | Partially functional |
| 3 | [Ration and nutrition](stage-03-ration-nutrition.md) | Partially functional |
| 4 | [Weather and thermal](stage-04-weather-thermal.md) | Partially functional |
| 5 | [Health and biosecurity](stage-05-health-biosecurity.md) | Partially functional |
| 6 | [Breeding and lifecycle](stage-06-breeding-lifecycle.md) | Partially functional |
| 7 | [Daily chores](stage-07-daily-chores.md) | Partially functional |
| 8 | [Products and grading](stage-08-products-grading.md) | Partially functional |
| 9 | [Sell or cull](stage-09-sell-cull.md) | Partially functional |
| 10 | [Manure](stage-10-manure.md) | Partially functional |
| 11 | [Death and disposal](stage-11-death-disposal.md) | Partially functional |
| 12 | [Profit and invariants](stage-12-profit-invariants.md) | Partially functional technically; economically negative; not runtime-verifiable |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) - every open finding with fix and
  positive/negative regression scenario, plus the closed findings.
- [verification.md](verification.md) - what was verified, how, and what was not.

## Evidence conventions

- **source-verified** - re-derived from current `src/` or catalog data in this pass.
- **committed-artifact** - existing tests/data; dated evidence, not proof of
  current behavior.
- **runtime-probed** - executed through a public dispatcher. **None in this pass.**
- **historical** - earlier report only; never used to establish current status.

## Persona record

The prompt's swine-benchmark persona was adopted for the audit, but no run was
executed: seed `farmbench-swine-audit-01`, ruleset `realism_v1`, livestock detail
`individual`, spatial 1 m with zones and grid, opening scenario `standard`
(10,000,000-cent starting capital fallback; `MF-START-SWINE` manure facility
instance; no swine herd at opening), horizon 365 days on the four-phase M/A/E/N
clock. Runtime behavior is marked **not re-probed** under the operator constraint
(no tests, no full check chain, no live model provider).

## Scope

In scope: the swine animal and everything it directly depends on - catalog
identity, housing caps, ration card, growth, breeding, health/reportables,
chores, products, sale/cull gates, manure, death/disposal, invariants. Out of
scope except as a direct dependency: the grain enterprise, bees, orchard,
greenhouse, processing line and other livestock.
