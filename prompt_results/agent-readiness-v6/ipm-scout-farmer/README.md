# IPM threshold-scout farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/40-ipm-scout-farmer.md`, re-derived from the current tree on 2026-12-29.

## Overall verdict

**Fully functional (source-verified; targeted regressions pass)** — all open findings IPM-01 through IPM-10 have been implemented and verified with targeted regression tests. The threshold-scouting loop now re-checks the economic threshold at activation/resume, scopes zone reads, allocates unique scouting record IDs through one shared allocator, gates resistance per product mode, resets the projection streak per season, uses stage- and guild-aware alerts and economic thresholds, suppresses re-treatment inside the minimum interval, aligns the paid visit with the walk's epidemiology model, and defers the RUP certification cut to activation.

- Technical support: **source-verified and regression-tested**; no fixed-seed dispatcher probe was executed.
- Economic result: **not verified at runtime**. Source-derived arithmetic shows threshold treatment can pay at catalogue values; no seed-1 or multi-seed run was performed and no profit claim is made.

## Remediation status (2026-12-31)

| ID | Severity | Current status |
|---|---|---|
| IPM-01 | High | Implemented and verified — threshold re-checked at activation and resume |
| IPM-02 | High | Implemented and verified — zone-scoped reads carry scope and cannot authorize whole-field sprays |
| IPM-03 | High | Implemented and verified — one shared scouting ID allocator plus invariant |
| IPM-04 | High | Implemented and verified — resistance gate evaluates the incoming product mode |
| IPM-05 | Medium | Implemented and verified — per-season streak reset and trajectory published |
| IPM-06 | Medium | Implemented and verified — stage- and guild-aware alerts; economic threshold on status |
| IPM-07 | Medium | Implemented and verified — recent control suppresses treat and the gate enforces the interval |
| IPM-08 | Medium | Implemented and verified — paid visit uses the walk's state-derived epidemiology |
| IPM-09 | Low | Implemented and verified — `nextFieldScoutingId` wired to walk/visit/worker |
| IPM-10 | Low | Implemented and verified — RUP cut deferred to activation when no operator is bound |

## Audit configuration (planned; not executed)

| Field | Value |
|---|---|
| Seed | `1` (planned only; not run) |
| Ruleset | `realism_v1`, difficulty `standard`, observability `full` |
| Opening scenario | canonical crop opening — one 40-acre field `F-001` (two opening zones), starting cash 10,000,000¢ |
| Horizon | 365 days, 4 phases/day (M/A/E/N) |
| Label policy | `standard` (default) unless the agent passes `strict` |
| Runtime probe | **not performed** — no operator authorization was provided |

## Evidence classes used

- **source-verified** — read directly from current `src/` and `lat.md/` in this pass.
- **committed-artifact** — none relied on for current status.
- **runtime-probed** — none.
- **historical** — prior finding IDs (`IPM-01`, `IPM-02`, `H-40-1`, `M-40-3`) carried forward only as labels.

## Stage verdicts (current, post-remediation)

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Functional — economic threshold now published beside pressure | source-verified + targeted tests |
| 2 | [Scouting](02-scouting.md) | Functional — shared unique IDs, zone scope, visit/walk epidemiology parity | source-verified + targeted tests |
| 3 | [Thresholds](03-thresholds.md) | Functional — stage/guild-aware alerts and recent-control suppression | source-verified + targeted tests |
| 4 | [Treatment](04-treatment.md) | Functional — threshold re-checked at activation/resume; per-mode resistance gate | source-verified + targeted tests |
| 5 | [Alternatives](05-alternatives.md) | Functional (source) — beneficials and mechanical weeding | source-verified |
| 6 | [Trajectory](06-trajectory.md) | Functional — per-season streak reset and trajectory publication | source-verified + targeted tests |
| 7 | [Profit](07-profit.md) | Not verified (economics); wiring source-verified | source-derived arithmetic, no run |

## Pre-remediation snapshot (2026-12-29 audit — retained)

### Pre-remediation stage verdicts

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Mostly functional — all reads live; threshold display uses action threshold, not economic threshold | source-verified |
| 2 | [Scouting](02-scouting.md) | Partially functional — fees/hours/bounds live; duplicate record IDs and dominated paid path | source-verified |
| 3 | [Thresholds](03-thresholds.md) | Partially functional — arithmetic and persisted infection live; recent-control suppression weak in treat boolean | source-verified |
| 4 | [Treatment](04-treatment.md) | Partially functional — booking, activation, settlement live; threshold not re-checked at activation | source-verified |
| 5 | [Alternatives](05-alternatives.md) | Functional (source) — beneficials and mechanical weeding both mutate real state and settle costs | source-verified |
| 6 | [Trajectory](06-trajectory.md) | Partially functional — live resistance rebuild works; gate is mode-agnostic, projection streak disagrees with live | source-verified |
| 7 | [Profit](07-profit.md) | Not verified (economics); wiring source-verified | source-verified arithmetic, no run |

## Findings (see [findings-and-fixes.md](findings-and-fixes.md))

All findings below were implemented and verified on 2026-12-31; see the appendices in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Pre-remediation findings list (2026-12-29 audit — retained)

| ID | Severity | Title |
|---|---|---|
| IPM-01 | High | Spray threshold decision is not re-checked at activation or resume |
| IPM-02 | High | Zone-scoped scout persists a field-level pressure/treatment record |
| IPM-03 | High | Duplicate scouting record IDs between free walk and paid visit |
| IPM-04 | High | Resistance gate uses field-wide peak instead of the product's mode |
| IPM-05 | Medium | `projectResistanceTrajectory` streak does not reset per season |
| IPM-06 | Medium | Pest alerts omit stage susceptibility and use guild-agnostic pressure |
| IPM-07 | Medium | Recent-control suppression barely moves the walk's `treat` boolean |
| IPM-08 | Medium | Paid `scout_field_visit` is dominated by free `scout_field` for treatment advice |
| IPM-09 | Low | `nextFieldScoutingId` is documented as the shared allocator with zero callers |
| IPM-10 | Low | Booking-time label checks see an unbound operator and can record a spurious RUP violation |

## Files

- [01-orientation.md](01-orientation.md)
- [02-scouting.md](02-scouting.md)
- [03-thresholds.md](03-thresholds.md)
- [04-treatment.md](04-treatment.md)
- [05-alternatives.md](05-alternatives.md)
- [06-trajectory.md](06-trajectory.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation/alert → ledger/NAV → invariants. Followed the current owner of each split symbol. No source, test, catalog, config or `lat.md/` file was modified.
