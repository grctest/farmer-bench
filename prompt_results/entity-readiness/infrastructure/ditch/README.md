# ditch — FarmBench individual-entity audit

Audit of the `ditch` infrastructure asset (drainage conveyance, annual due day 90)
for `prompts/plan-prompt/infra-01-ditch.md`. Re-derived from the current tree on
2026-12-29. Static, source-first audit: no `bun test`, no full check chain, no
live model provider and no fixed-seed dispatcher probe were run.

## Fixture (declared, not executed)

| Field | Value |
|---|---|
| Seed | `ditch-audit-2026` (fixed, for an authorized follow-up probe) |
| Ruleset | default `resolveRunConfig` (one realism mode; no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` — standard opening, six fields, barn/silo structures, opening `grain_bin` + `silo` infrastructure assets — plus one registered `ditch` (id `ditch-audit`, field scope `F-001`) |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks) |

## Verdict

**Partially functional.**

- **Technical support: partial.** Identity, bounded state, seeded inspection,
  Night failure, notices, field blocking, direct repair, weather/flood damage,
  observation and NAV all resolve in the current tree and are wired to live
  callers. Two advertised capabilities do not hold the loop together in the
  default path: the `construct` work-order repair route is self-blocked by the
  failed field gate (DITCH-01), and a completed construct order does not mutate
  the asset or announce the claim call (DITCH-02). Infrastructure assets also
  never decay in condition, so the annual 90-day inspection has zero risk on an
  undamaged ditch (DITCH-03), and the "general field derate" persisted by
  `fieldInfrastructureServiceFactor` has no live reader (DITCH-04).
- **Economic result: not viable on source-derived arithmetic (not re-probed).**
  Registration is 100,000c, repair is 15% (15,000c), inspection is free, and a
  healthy ditch changes no service factor (with or without the asset the
  drainage factor is 1). The asset is therefore a pure liability for a rational
  agent, with free disposal (`dispose_infrastructure_asset`); see DITCH-05.

## Evidence classes used

- `source-verified` — read from the current `src/`/`lat.md/` tree in this pass.
- `committed-artifact` — an existing test or committed report (not re-executed).
- `runtime-probed` — **none** in this pass (no operator authorization).
- `historical` — a prior audit or changelog statement only.

## Key evidence matrix (entity summary)

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes (except alias drift) | one registry entry per tool; phases `M/A/E`; phase `*` reads; provider-visible; generated schemas carry both `assetId`/`asset_id` spellings, but `asset_id` is not normalized (DITCH-08) |
| Reachable | Yes | tools need no opening state, prerequisite or certification; `context.seed` is supplied by the runner; registration checks cash/inventory/field |
| Executed | Partial | register/inspect/repair/status/protect/dispose have live handlers; Night risk and notices run from `runNightAutomations`; the `construct` order completion path is inert for `construct_infrastructure` and is blocked by the failed asset itself (DITCH-01/02) |
| Effective | Partial | failure sets `failed`, −15 condition, blocks the field, derates tiled drainage, raises flood-runoff exposure and writes NAV down; no routine condition decay; healthy ditch has no positive service |
| Observable & recoverable | Yes with caveats | `get_infrastructure_status`, `infrastructure.assets`, `assetWatch`, `INFRASTRUCTURE_*` notices with `enablingTool`; `daysUntilDue` is not year-aware (DITCH-07); re-inspect misreports `failed` (DITCH-06) |
| Settled & durable | Yes | single NAV pricer (`infrastructureAssetNavValueCents`) inside `structures`, failure writes down once, repair restores; `assertInfrastructureState` in `assertStateInvariants` |
| Repeatable & economical | Tech: yes (year-aware overdue clock, per-year notice suppression). Economic: negative (DITCH-05) |

## Findings index

| ID | Severity | Summary |
|---|---|---|
| DITCH-01 | High | Construct work order is blocked by the failed ditch it is meant to repair |
| DITCH-02 | Medium | `construct_infrastructure` completion does not mutate the asset and gives no claim hint |
| DITCH-03 | Medium | Infrastructure assets have no condition decay; day-90 inspection risk is 0 on a healthy ditch |
| DITCH-04 | Medium | `field.infrastructureServiceFactor` is persisted but has no live reader |
| DITCH-05 | Medium | Healthy ditch provides no positive service; registration is a pure liability (economic) |
| DITCH-06 | Medium | Re-inspecting a failed asset can return `OK` with `failed:false` while state stays failed |
| DITCH-07 | Medium | `get_infrastructure_status.daysUntilDue` is not year-aware and contradicts `overdueDays` |
| DITCH-08 | Medium | Advertised `asset_id` alias is ignored; camelCase `workOrderId` is ignored by repair |
| DITCH-09 | Low | `dispose_infrastructure_asset` leaves stale field service derate |
| DITCH-10 | Low | Storm alert write-down excludes infrastructure asset loss |
| DITCH-11 | Low | Construct repair keeps the same-year failure-notice suppression stamp |
| DITCH-12 | Low | Pasture assignment blocks on any failed asset kind, not just fence/gate |
| DITCH-13 | Low | Inspection RNG draw is not year-scoped |
| DITCH-14 | Low | Test/doc drift around infrastructure observations and NAV |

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
  re-checked against the current source. In particular the claim that
  `fieldInfrastructureServiceFactor` persists a general field derate is true,
  but no live caller reads the persisted value (DITCH-04); and
  `infrastructureAssetNavCents` delegates to the single pricer (confirmed).

