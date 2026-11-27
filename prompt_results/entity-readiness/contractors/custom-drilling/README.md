# Custom drilling (`drill`) — individual-entity readiness audit

## Scope

One hireable service only: the `drill` custom-hire row of `CONTRACTOR_SERVICES`, its
20-crew-day weekly pool, week-6 peak with a 3-week Gaussian spread, the
2800¢/acre base rate capped at 7000¢/acre, the 8-week quote surface, the 9-week
booking scan, 0.8–1.2 reputation capacity factor, 25% cancellation term, and the
rule that immediate use is rejected and redirected to `plant_field`. Fields,
seed, crops, owned drills/operators and weather appear only where the hire
depends on them. `plant`, `till`, `tiling`, `spraying`, `baling`, `trucking`,
`combine_harvest` and `hauling` are out of scope except as contrast cases.

## Persona and evidence posture

- **Seed:** `1` (fixed; used for all pool/draw arithmetic cited here).
- **Ruleset:** `standard`, `runConfig.allowExternalLabor` default (`undefined`, i.e. allowed).
- **Opening scenario:** `standard` (`CANONICAL_OPENING_ID`, `opening-scenarios.ts:23`).
- **Horizon:** one crop year, days 1–365; a second 365-day season for the repeatability stage.
- **Runtime:** **not re-probed.** No dispatcher probe and no model provider were run
  (not authorized). Every material claim below is `source-verified` from the
  current `src/` tree, or `committed-artifact` / `historical` where explicitly
  labelled. No runtime success is claimed.

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional. Identity, exposure, quote math,
  capacity booking, cancellation penalty and Night cost settlement are present
  and source-live. The enabling contract is broken on the booked path: the
  Night settlement can create a stand from an unrelated or merely proposed
  `plant_field` order with no seed drawdown, no soil-temperature/frost gate and
  no check that the booked field is the ordered field — and can throw inside
  the Night tick. Honouring a drill booking never awards the advertised +2
  reputation.
- **Economic viability:** **Not verifiable**, and source-verified as containing
  an economically exploitable value-minting path (CD-01) and a pure cash sink
  (CD-10). The 2800¢ reference rate and any single seed do not establish
  entity profitability.

## Findings by severity

| Severity | Count | IDs |
|---|---:|---|
| Critical | 1 | CD-01 |
| High | 3 | CD-02, CD-07, CD-10 |
| Medium | 5 | CD-03, CD-04, CD-05, CD-08, CD-13 |
| Low | 2 | CD-06, CD-09 |
| **Total** | **11** | |

## Stage verdicts

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, service ID, discovery | Fully functional |
| 2 | What it does vs. what it records | Partially functional |
| 3 | Seasonal capacity windows | Partially functional |
| 4 | Booking, lead time, capacity | Partially functional |
| 5 | Pricing, rate curve, reputation | Fully functional |
| 6 | Quality and enabling-tool gates | Not functional |
| 7 | Cancellation, penalties, failures | Partially functional |
| 8 | Interaction with fields/machines/staff | Partially functional |
| 9 | Settlement and ledger/NAV | Partially functional |
| 10 | Standing and reputation consequences | Partially functional |
| 11 | Observation and next enabling tool | Partially functional |
| 12 | Profit, invariants, repeatability | Not verifiable |

## Documents

- [stage-1-identity-discovery.md](stage-1-identity-discovery.md)
- [stage-2-what-it-does.md](stage-2-what-it-does.md)
- [stage-3-seasonal-capacity.md](stage-3-seasonal-capacity.md)
- [stage-4-booking-lead-time.md](stage-4-booking-lead-time.md)
- [stage-5-pricing-reputation.md](stage-5-pricing-reputation.md)
- [stage-6-enabling-gates.md](stage-6-enabling-gates.md)
- [stage-7-cancellation-failures.md](stage-7-cancellation-failures.md)
- [stage-8-interactions.md](stage-8-interactions.md)
- [stage-9-settlement-nav.md](stage-9-settlement-nav.md)
- [stage-10-standing.md](stage-10-standing.md)
- [stage-11-observation.md](stage-11-observation.md)
- [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked defects, exact fixes, positive/negative regressions
- [verification.md](verification.md) — read set, evidence classes, probe authorization, source-symbol index
