# Dairy cow entity audit (source-only)

Audit of FarmBench's `dairy_cow` animal ("Dairy cow") as one end-to-end milk
enterprise. Ruleset: `realism_v1` (the only mode). Recorded persona: seed `7`,
default opening scenario, 365-day horizon, a 6-40 head herd with a freestall, a
parlor and a bulk tank. No seed was run: runtime behavior is **not re-probed** (no
dispatcher probe, no live model provider, no full test suite, per the re-run rules).

## Verdict

- **Overall: Partially functional.**
- **Technical support: partial.** Acquisition (6-40, 200,000 c/head), the four-part
  TMR with yield/health penalties, heat/water/ventilation levers, masthead SCC and
  withdrawal gates, the HPAI milk hold, the Wood lactation curve, component/SCC
  pricing, carcass grading, cull classification and the tank physics are live.
  The milk catalog price is 2.2x its own documented anchor, a mature cow cannot
  re-breed for 450 days after calving, and dry-off/SCC/withdrawal have competing
  authorities.
- **Economic viability: not verified.** No fixed-seed dairy year was run. At the
  42 c/lb milk anchor the source economics look strongly positive; at the
  documented $19/cwt anchor they are far weaker. Neither figure is a run result.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 6 |
| Low | 7 |

## Stage index

| # | Stage | Document | Status |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | Fully functional (source) |
| 2 | Housing and siting | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional |
| 3 | Ration and nutrition | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Partially functional |
| 4 | Weather and thermal | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional |
| 5 | Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional |
| 6 | Breeding and lifecycle timing | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) | Partially functional |
| 7 | Daily chores | [stage-07-daily-chores.md](stage-07-daily-chores.md) | Partially functional |
| 8 | Products and quality grading | [stage-08-products-grading.md](stage-08-products-grading.md) | Partially functional |
| 9 | Sell or cull, price by grade | [stage-09-cull-pricing.md](stage-09-cull-pricing.md) | Fully functional (source) |
| 10 | Byproducts and manure | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) | Partially functional |
| 11 | Death, disposal, disease failure | [stage-11-death-disposal.md](stage-11-death-disposal.md) | Partially functional |
| 12 | Profit, invariants, repeatability | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | Not verifiable (economic); partial technical |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md); method and
limits are in [verification.md](verification.md).

## Evidence classes

Every material claim is **source-verified**, **committed-artifact**,
**runtime-probed** (none here) or **historical** (prior report, not current
authority). Source-derived arithmetic can prove an impossibility; it cannot prove
a dispatcher path succeeds. Prior caveat IDs DC-01 and DC-02 are preserved for the
still-open dry-off and SCC issues, re-derived here from source.
