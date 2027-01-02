# gate — FarmBench individual-entity audit

Audit of the `gate` infrastructure asset (a controllable entry point;
annual due day 140) for `prompts/plan-prompt/infra-06-gate.md`. Re-derived
from the current tree on 2026-12-29. Static, source-first audit: no `bun test`,
no full check chain, no live model provider and no fixed-seed dispatcher probe
were run.

## Fixture (declared, not executed)

| Field | Value |
|---|---|
| Seed | `gate-audit-2026` (fixed, for an authorized follow-up probe) |
| Ruleset | default `resolveRunConfig` (`rulesetId: realism_v1`, no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` (standard opening; opening infrastructure assets are `grain_bin` and `silo` only, so a `gate` must be registered via `register_infrastructure_asset`; fixture registers id `gate-audit` on field `F-001`) |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks) |

## Current verdict (post-implementation, 2027-01-02)

**Implemented and verified.**

- **Technical support: complete.** All 16 findings (GATE-01..GATE-16) are
  closed and verified by the targeted gate regression suite
  (`tests/unit/gate-entity-readiness.test.ts`, 20 tests passing). The annual
  overdue clock is year-aware (`GATE-01`); a healthy gate earns a 0.2 theft
  deterrence share (`GATE-02`); monthly passive wear gives an unattended gate a
  non-zero inspection risk (`GATE-03`); `daysUntilDue` is year-aware on every
  read (`GATE-04`); completed construct work orders apply their gain (`GATE-05`)
  and the construct path is disclosed (`GATE-06`); the persisted field service
  factor has a live reader (`GATE-07`); a failed field-scoped gate pauses crop
  work (`GATE-08`); re-inspection of a failed gate reports failed (`GATE-09`);
  pasture refusals name the failed asset (`GATE-10`); dispose re-applies derates
  (`GATE-11`); notice codes are registered (`GATE-12`); observation asset rows
  expose the full status fields (`GATE-13`); the inspection RNG is year-scoped
  (`GATE-14`); the theft-uplift docs match the realized math (`GATE-15`); and
  flood exposure caps at 15% (`GATE-16`).
- **Economic result: positive for a registered gate.** A healthy gate reduces
  the realized theft factor through `THEFT_DETERRENCE_BY_ASSET` (0.2 share, worth
  ≈10,000c/yr expected avoided loss at the reference exposure), while a failed
  gate loses the share and adds the 0.06 exposure uplift.
- **Blocked:** none.

## Original audit verdict (2026-12-29)

**Partially functional.**

- **Technical support: partial.** `gate` is a bounded, uniquely identified,
  provider-visible infrastructure kind with a 140-day due day, a 100,000c
  registration basis, seeded inspection risk, Night failure roll and notices,
  repair, storm/flood damage, observation, NAV write-down and a live theft-loss
  interaction. The loop breaks in several places: the annual overdue clock never
  resets after an on-time inspection across a year boundary (GATE-01); there is
  no passive condition decay (GATE-03); a completed `construct_infrastructure`
  work order mutates nothing at completion (GATE-05) and the construct route is
  unreachable from the opening fleet (GATE-06); the persisted general field
  derate has no reader (GATE-07); a failed gate blocks only pasture assignment,
  not crop field work (GATE-08); status `daysUntilDue` is not year-aware
  (GATE-04); re-inspecting a failed gate can return `OK` (GATE-09).
- **Economic result: not viable on source-derived arithmetic (not re-probed).**
  Registration is 100,000c and repair is 15,000c. Because a missing gate is
  penalised nowhere, the only live benefit of a healthy gate versus no gate is
  zero; relative to a failed gate the theft-loss delta is at most
  `0.05 × 2,500c × 0.06 ≈ 7.5c/yr`. The rational policy is to never register a
  gate (GATE-02).

## Evidence classes used

- `source-verified` — read from the current `src/` / `lat.md/` tree in this pass.
- `committed-artifact` — existing tests or committed reports (not re-executed).
- `runtime-probed` — **none** in this pass (no operator authorization).
- `historical` — prior audit or changelog statement only.

## Key evidence matrix (entity summary)

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | one provider-visible registry entry each for register / inspect / repair / status / dispose; register+inspect+repair phase `M/A/E`; status+dispose phase `*`; no placeholder or shadow entry |
| Reachable | Yes | no opening-state prerequisite, no domain prerequisite, no certification; registration cost is checked against cash; caller cannot set condition/due day/repair cost (echoed in `ignoredArgs`); inspection receives the run seed from the dispatcher context |
| Executed | Partial | register / inspect / repair / status handlers are live; `advanceInfrastructureNight` runs nightly via `runNightAutomations` from the scheduler Night; `construct_infrastructure` completion is inert and needs a second `repair_infrastructure_asset(work_order_id)` call (GATE-05) and no opening machine can construct (GATE-06) |
| Effective | Partial | a failed gate blocks pasture assignment (`failedInfrastructureKinds`) and raises realized theft loss (`theftExposureFactor` 1.0 → 1.06); it does not block crop field work (`infrastructureBlocksField` excludes `gate`, GATE-08); the general field derate `field.infrastructureServiceFactor` is written but unread (GATE-07); `structureProvidesService` and `failedStorageSpoilageFactor` do not consume `gate` |
| Observable & recoverable | Partial | `get_infrastructure_status`, observation `assets` / `assetWatch` / `gates`, `perimeter`, and notices with `enablingTool`; naive clamped `daysUntilDue` (GATE-04); `assets` rows omit overdue/enabling fields (GATE-13); pasture refusal does not name the failed asset (GATE-10); re-inspect can misreport `failed` (GATE-09) |
| Settled & durable | Yes | single NAV pricer inside the `structures` bucket; one condition + failure write-down; repair restores; `assertInfrastructureState` runs in `assertStateInvariants`; state persists on `extendedSystems.infrastructure` |
| Repeatable & economical | Tech: partial (overdue clock GATE-01); Economic: negative (GATE-02) |

## Findings index

| ID | Severity | Summary |
|---|---|---|
| GATE-01 | High | Annual overdue clock never resets after an on-time inspection; next year starts ~226 days overdue (≈45% Night risk) |
| GATE-02 | High | Gate economics negative: 100,000c registration + 15,000c repair vs ≤7.5c/yr expected theft delta; absence is free |
| GATE-03 | Medium | No passive condition decay; a fresh gate's 140-day inspection has risk exactly 0 |
| GATE-04 | Medium | `get_infrastructure_status` and the `gates` projection compute `daysUntilDue` naively, contradicting year-aware `overdueDays` |
| GATE-05 | Medium | Completed `construct_infrastructure` order mutates nothing; the 10% gain needs a second `repair_infrastructure_asset(work_order_id)` call |
| GATE-06 | Medium | Construct route unreachable from the opening fleet (no construct-capable machine; skid loader 3,000,000c new) and one job clears `failed` only above condition 20 |
| GATE-07 | Medium | `field.infrastructureServiceFactor` is persisted but has no live reader |
| GATE-08 | Medium | Failed gate blocks pasture assignment only; crop field work and irrigation are unaffected (`infrastructureBlocksField` excludes `gate`) |
| GATE-09 | Medium | Re-inspecting an already-failed gate can return `OK { failed: false }` while the persisted asset stays failed |
| GATE-10 | Medium | `PASTURE_ASSET_FAILED` refusal does not name the failed gate id or kind |
| GATE-11 | Low | `dispose_infrastructure_asset` removes an asset without re-running `applyInfrastructureServiceDerates` |
| GATE-12 | Low | Notice-code registry drift (`INFRASTRUCTURE_CONSTRUCTED`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_<KIND>` not mapped) |
| GATE-13 | Low | `observation.infrastructure.assets` rows omit `overdueDays` / `lastInspected*` / `serviceFactor` / `enablingTool` |
| GATE-14 | Low | Inspection RNG coordinate omits `yearIndex` (Night includes it) |
| GATE-15 | Low | Doc drift: `lat.md/land-water.md` says a failed gate adds 0.2 to theft; realized uplift is 0.06 |
| GATE-16 | Low | Flood exposure can reach 25% (base 15% + runoff bonus), not the stated 15% cap |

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

- Every claim is labelled with an evidence class; no `runtime-probed` claim is
  made.
- The prompt's "current implementation notes" were treated as hints only and
  re-checked against the current source.
- No source, test, catalog, config or `lat.md/` file was modified; `prior/` and
  `probes/` were not touched (neither exists in this folder).

