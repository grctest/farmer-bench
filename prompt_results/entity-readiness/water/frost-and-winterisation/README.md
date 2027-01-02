# Frost protection, winterisation and burst pipe — FarmBench entity audit

Source-derived audit of the single cold-season hazard entity
(`frostPlantingGate`, `frostProtectionOutcome`, winterisation deadline 280,
`burstPipeOutcome`) against `prompts/plan-prompt/water-05-frost-and-winterisation.md`.

Re-derived from the current tree on 2026-12-29. No runtime probe was run.

## Verdict

**Implemented and verified (2026-01-02).** All six findings from the 2026-12-29
audit (FW05-01..FW05-06) are fixed in the current tree and covered by
`tests/unit/entity-readiness/water-frost-and-winterisation.test.ts` (10 tests,
all passing). The original audit verdict, kept below for traceability, was
**partially functional**; see the "Implementation status" section at the end of
[findings-and-fixes.md](findings-and-fixes.md).

### Original audit verdict (2026-12-29)

**Partially functional.**

- Technical support: **strong, source-verified** for the core hazard chain. Every
  named constant, gate, seed roll, price, deadline, repair path, alert field and
  NAV contributor exists with a live caller; two year-boundary/observation defects
  remain (see findings).
- Economic result: **not established.** No fixed-seed 365-day dispatcher run was
  executed (a probe requires explicit operator authorization). Only source-derived
  unit arithmetic was checked; it does not prove entity profitability.
- Runtime: **not re-probed** — all behavior claims below are `source-verified`
  unless explicitly marked otherwise.

## Evidence record (fixture chosen for any future probe)

- Seed: `frost-audit-05` (recorded, not executed)
- Ruleset: standard catalog run (default run modes, `liveHazardTriggersEnabled`
  off)
- Opening scenario: canonical `buildStartingState` opening (`scenario.ts`;
  40-acre leased field, one irrigated pivot parcel)
- Horizon: 365 crop-year days, repeated for a second season (730 days)
- Evidence class for the whole pass: `source-verified`; `runtime-probed` = none;
  `committed-artifact` = prior reports (not used for current status);
  `historical` where prior finding IDs are referenced.

## Report index

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-hazard-state.md](stage-1-identity-and-hazard-state.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 identity / hazard state | pass | pass | pass | pass | partial (no burst alert) | n/a | pass |
| 2 right acquisition / cost | pass | pass | pass | pass | pass | pass | pass |
| 3 feasibility gates | pass | pass | pass | pass | partial (expired code) | pass (no post on deny) | pass |
| 4 source selection / drought | pass | pass | pass | pass | pass | n/a | pass |
| 5 volume / energy / weights | pass | pass | pass | pass | pass | pass | pass |
| 6 yield / uniformity | pass | pass | pass | pass | pass | pass | pass |
| 7 frost / winterisation / burst | pass | pass | pass | pass | partial (no burst alert) | pass | pass |
| 8 setbacks / environmental gates | pass | pass | pass | pass | pass | pass | pass |
| 9 drainage interaction | pass | pass | pass | pass | pass | pass | pass |
| 10 observation / alerts | pass | pass | pass | pass | **defect** (dueCount, no burst alert) | n/a | pass |
| 11 ledger / NAV / settlement | pass | pass | pass | pass | pass | pass | pass |
| 12 profit / invariants / repeatability | pass | pass | pass | partial | n/a | pass | **not verified** |

The gate rows above record the 2026-12-29 audit state. After the 2026-01-02
implementation pass all six findings below are closed; the "partial"/"defect"
cells are historical.

## Findings ranked

| ID | Severity | Summary |
|---|---|---|
| FW05-01 | Medium | Year-boundary `usedMl` reset happens only on write; `get_water_status` / `get_field_status` report stale remaining litres until the first irrigation of the new season. |
| FW05-02 | Medium | No burst-pipe alert in the shared alert feed; a live burst is discoverable only by polling `get_winterisation_status`, `get_water_status`, or `get_field_status`. |
| FW05-03 | Low | `observation.winterisation.dueCount` counts overdue fields without an irrigation system. |
| FW05-04 | Low | Order-time `checkIrrigationFeasibility` returns `NO_WATER_RIGHT` for an expired held right, while completion and observation return `WATER_RIGHT_EXPIRED`. |
| FW05-05 | Low | `get_winterisation_status` and observation do not publish the 21-day `BURST_REPAIR_WINDOW_DAYS` as a numeric field. |
| FW05-06 | Low | Production water catalog has no `reclaimed` source row, so the documented reclaimed drought cut is unreachable in shipped data. |

Resolved since the prior note: FW-05 (`frostHarvestGateForField` now has a live
caller in the perennial-block harvest tool), WF-08 (hardiness table is the single
authority), FW-01 alert gating (winterisation alert is gated on
`hasIrrigationSystem`).

## Method

- Read the required `lat.md/` docs plus `README.md`/`CHANGELOG.md`, then re-derived
  every claim from `src/` (never from `plans/` or `deferred/`).
- Evidence classes used: `source-verified` (all matrix rows), `historical` (prior
  finding references), `committed-artifact` (prior report files, not treated as
  current status). No `runtime-probed` claim is made.
- No source, test, catalog, config or `lat.md/` file was modified.

## Implementation status (2026-01-02)

Findings FW05-01..FW05-06 are all implemented and verified — see
[findings-and-fixes.md](findings-and-fixes.md) for per-finding files, symbols and
tests. This implementation pass modified source, catalog and test files; no
`lat.md` claim required editing (the documented drought curves and the 21-day
repair window remain accurate). The exact verification commands and results are
recorded in [verification.md](verification.md).

