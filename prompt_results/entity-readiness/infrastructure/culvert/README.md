# culvert — FarmBench individual-entity audit

Audit of the `culvert` infrastructure asset (a water-crossing under a lane;
annual due day 120) for `prompts/plan-prompt/infra-02-culvert.md`. Re-derived
from the current tree on 2026-12-29. Static, source-first audit: no `bun test`,
no full check chain, no live model provider and no fixed-seed dispatcher probe
were run.

## Fixture (declared, not executed)

| Field | Value |
|---|---|
| Seed | `culvert-audit-2026` (fixed, for an authorized follow-up probe) |
| Ruleset | default `resolveRunConfig` (one realism mode, no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` (standard opening, six fields, opening barn/silo structures and opening `grain_bin` + `silo` assets) plus one registered `culvert` (id `culvert-audit`, field scope `F-001`) |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks) |

## Verdict

**Fully functional (technical), 2027-01-01 implementation pass.**

All 14 findings from the 2026-12-29 audit are implemented and covered by
targeted regression tests; see the *Implementation status* section of
[findings-and-fixes.md](findings-and-fixes.md) and the exact commands in
[verification.md](verification.md).

- **Technical support: full.** `culvert` is a bound, uniquely identified,
  provider-visible infrastructure kind with the 120-day due day, 100,000c
  registration basis, seeded inspection risk, Night failure roll, notices,
  field blocking, direct and `construct` repair, storm/flood damage, observation
  and NAV all wired to live callers. The loop now closes end to end: the annual
  overdue clock counts from the next crop year after an inspection
  (CULVERT-01), a `construct` order bound to a failed culvert is no longer
  paused by the field block it exists to clear (CULVERT-02) and its completion
  restores the asset (CULVERT-03), infrastructure assets wear monthly
  (CULVERT-04), the persisted general field derate has an agronomy consumer
  (CULVERT-05), a healthy drainage asset lifts the field service over the
  no-asset baseline (CULVERT-06), the status countdown is year-aware
  (CULVERT-07), and re-inspection reports state-derived failure (CULVERT-08).
- **Economic result: no longer a pure liability.** A healthy culvert now
  carries a bounded 5% field-drainage service uplift
  (`FIELD_INFRASTRUCTURE_SERVICE_UPLIFT`) consumed by the agronomy
  physical-quality fold, so registration has a positive service to trade
  against its 100,000c basis and 15,000c repair. The uplift is a provisional
  `estimate/low` value, not a calibrated economic model result.

*Original 2026-12-29 audit verdict (kept for the record): Partially
functional — technical partial, economic negative (CULVERT-01..14).*

- **Technical support at audit: partial.** `culvert` is a bound, uniquely identified,
  provider-visible infrastructure kind with the 120-day due day, 100,000c
  registration basis, seeded inspection risk, Night failure roll, notices,
  field blocking, direct repair, storm/flood damage, observation and NAV all
  wired to live callers. The loop nevertheless breaks in several places: the
  annual overdue clock adds a full year after any inspection
  (CULVERT-01); a `construct` work order is paused by the failed culvert it is
  meant to repair (CULVERT-02) and completion mutates nothing (CULVERT-03);
  infrastructure assets never decay in condition (CULVERT-04); the persisted
  general field derate has no reader (CULVERT-05); and status/observation
  disagree on the due countdown (CULVERT-07).
- **Economic result at audit: not viable on source-derived arithmetic (not
  re-probed).** Registration is 100,000c, repair is 15% (15,000c), inspection
  is free, and a healthy culvert changes no service factor (factor 1 with or
  without the asset). The asset is a pure liability; the rational policy is
  never to register it, and to dispose for free if one exists (CULVERT-06).

## Evidence classes used

- `source-verified` — read from the current `src/` / `lat.md/` tree in this pass.
- `committed-artifact` — existing tests or committed reports (not re-executed).
- `runtime-probed` — **none** in this pass (no operator authorization).
- `historical` — prior audit or changelog statement only.

## Key evidence matrix (entity summary)

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | exactly one registry entry per tool; `register`/`inspect`/`repair` phase `M/A/E`; `get_infrastructure_status`, `get_structure_status`, `get_drainage_status` phase `*`; provider-visible; no placeholder/shadow |
| Reachable | Yes | no opening-state prerequisite, capacity, certification or enabling tool required beyond cash for register and a run seed for inspect (`runner/dispatcher.ts` supplies `session.run.seed`); callers cannot set `conditionPct`, `dueDay`, `repairCostCents` |
| Executed | Partial | register/inspect/repair/status/protect/dispose handlers are live; `advanceInfrastructureNight` runs from `runNightAutomations` on the scheduler Night; `construct_infrastructure` completion is inert and blocked by the failed asset (CULVERT-02/03) |
| Effective | Partial | failed culvert blocks field work (`infrastructureBlocksField`), derates tiled drainage to 0.55, adds flood-exposure bonus and writes NAV; healthy culvert has no positive service and no condition decay (CULVERT-04/05/06) |
| Observable & recoverable | Partial | `get_infrastructure_status`, `observation.infrastructure.assets`, `assetWatch`, `INFRASTRUCTURE_*` notices with `enablingTool`; year-boundary countdown wrong (CULVERT-01/07); re-inspection can misreport (CULVERT-08) |
| Settled & durable | Yes | single NAV pricer (`infrastructureAssetNavValueCents`) inside `structures`; failure writes down once, repair restores; `assertInfrastructureState` in `assertStateInvariants`; state persists on `extendedSystems.infrastructure` |
| Repeatable & economical | Tech: partial (year-boundary clock off by one year). Economic: negative (CULVERT-06) |

## Findings index

| ID | Severity | Summary |
|---|---|---|
| CULVERT-01 | High | Annual overdue clock adds 365 days after any inspection; year-2 due date reads 365 days overdue (risk 0.73) |
| CULVERT-02 | High | `construct` work order is paused by the failed culvert it is meant to repair |
| CULVERT-03 | Medium | `construct_infrastructure` completion does not mutate the asset and gives no claim hint |
| CULVERT-04 | Medium | Infrastructure assets have no condition decay; healthy culvert due-day inspection risk is 0 |
| CULVERT-05 | Medium | `field.infrastructureServiceFactor` is persisted but has no live reader |
| CULVERT-06 | Medium | Healthy culvert provides no positive service; registration is a pure liability (economic) |
| CULVERT-07 | Medium | `get_infrastructure_status.daysUntilDue` is not year-aware and clamps to 0, contradicting `overdueDays` |
| CULVERT-08 | Medium | Re-inspecting a failed asset can return `OK` / `failed:false` while state stays failed |
| CULVERT-09 | Low | Inspection RNG draw is not year-scoped |
| CULVERT-10 | Low | `dispose_infrastructure_asset` leaves stale field service derate |
| CULVERT-11 | Low | `STRUCTURE_STORM_DAMAGE` notice write-down excludes infrastructure asset loss |
| CULVERT-12 | Low | Construct repair keeps the same-year failure-notice suppression stamp |
| CULVERT-13 | Low | `observation.infrastructure.assets` rows omit overdue/repair/enabling fields the status tool exposes |
| CULVERT-14 | Low | Committed test drift (registered condition 80 vs 100) and undeclared `construct_infrastructure` effect kind |

Full fix proposals and positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — method, anchors, what was and was not run
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes
- [01-identity-registration.md](01-identity-registration.md)
- [02-inspection-condition.md](02-inspection-condition.md)
- [03-night-failure-notices.md](03-night-failure-notices.md)
- [04-field-blocking.md](04-field-blocking.md)
- [05-build-repair.md](05-build-repair.md)
- [06-enterprise-interaction.md](06-enterprise-interaction.md)
- [07-storm-flood-weather.md](07-storm-flood-weather.md)
- [08-observation-alerts.md](08-observation-alerts.md)
- [09-nav-scoring.md](09-nav-scoring.md)
- [10-failure-recovery.md](10-failure-recovery.md)
- [11-profit-repeatability.md](11-profit-repeatability.md)

## Method notes

- Every claim below is labelled with its evidence class; no `runtime-probed`
  claim is made.
- The prompt's "current implementation notes" were treated as hints only and
  re-checked against the current source.
- No source, test, catalog, config or `lat.md/` file was modified; `prior/` and
  `probes/` were not touched.
