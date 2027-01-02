# fence — FarmBench individual-entity audit

Audit of the `fence` infrastructure asset (a livestock and boundary fence;
annual due day 140) for `prompts/plan-prompt/infra-05-fence.md`. Re-derived from
the current tree on 2026-12-29. Static, source-first audit: no `bun test`, no
full check chain, no live model provider and no fixed-seed dispatcher probe were
run.

## Fixture (declared, not executed)

| Field | Value |
|---|---|
| Seed | `fence-audit-2026` (fixed, for an authorized follow-up probe) |
| Ruleset | default `resolveRunConfig` (`rulesetId: realism_v1`, no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` (standard opening, field `F-001` etc., opening `perimeter_fence` structure, opening `grain_bin` + `silo` assets) plus one registered `fence` (id `fence-audit`, field scope `F-001`) |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks) |

## Verdict

**Fully functional (after remediation, 2027-01-01).**

The original audit below found `fence` partially functional with 12 open
findings (FENCE-01..12). All 12 are now **implemented and verified** (see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01)):
the annual overdue clock resets after an on-time inspection, the opening
perimeter fence is a single linked book, condition wears passively, construct
completion applies, the construct path is surfaced, the field service factor
has a live reader, status and observation agree on the countdown, pasture
refusal names the failed asset, the flood cap is the published 15%, the storm
scope is field-aware and the localized drift is closed. A healthy fence now
earns a 0.3 theft deterrence share, so it is no longer a pure liability; the
remaining economics are a design outcome, not a defect.

Original audit verdict (2026-12-29), preserved for evidence:

**Partially functional.**

- **Technical support: partial.** `fence` is a bound, uniquely identified,
  provider-visible infrastructure kind with a 140-day due day, a 100,000c
  registration basis, seeded inspection risk, Night failure roll, notices,
  pasture blocking, theft-loss uplift, storm/flood damage, observation and NAV
  all wired to live callers. The loop breaks in several places: the annual
  overdue clock never resets after an on-time inspection and reaches 365 days
  overdue by the next year (FENCE-01); the opening fence is a parallel,
  unlinked structure/paddock book (FENCE-02); condition never decays passively
  (FENCE-04); a completed `construct_infrastructure` order mutates nothing
  (FENCE-05) and the construct route is unreachable with the opening fleet
  (FENCE-06); the persisted general field derate has no reader (FENCE-07);
  status and asset watch disagree on the countdown (FENCE-08); the pasture
  refusal does not name the asset (FENCE-09); storm damage hits every fence and
  flood can exceed the stated 15% cap (FENCE-10).
- **Economic result: not viable on source-derived arithmetic (not re-probed).**
  Registration is 100,000c and repair is 15,000c; the only live benefit is a
  ≤17.5c/yr expected theft-loss reduction (5% × 2,500c × 0.14 exposure delta).
  The rational policy is never to register a fence and to `dispose` one if it
  exists (FENCE-03).

## Evidence classes used

- `source-verified` — read from the current `src/` / `lat.md/` tree in this pass.
- `committed-artifact` — existing tests or committed reports (not re-executed).
- `runtime-probed` — **none** in this pass (no operator authorization).
- `historical` — prior audit or changelog statement only.

## Key evidence matrix (entity summary)

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | one registry entry per tool; register/inspect/repair phase `M/A/E`, status phase `*`; provider-visible; no placeholder/shadow |
| Reachable | Yes | no opening-state prerequisite; no certification or capacity gate; callers cannot set `conditionPct`, `dueDay`, `repairCostCents`; inspection needs a run seed (supplied) |
| Executed | Partial | register/inspect/repair/status/protect/dispose handlers live; `advanceInfrastructureNight` runs on the scheduler Night via `runNightAutomations`; construct completion is inert and unreachable from the opening fleet (FENCE-05/06) |
| Effective | Partial | failed fence raises theft loss (1.0 → 1.14) and blocks pasture assignment; healthy fence has no derived field service and no condition decay; `field.infrastructureServiceFactor` unread (FENCE-04/07) |
| Observable & recoverable | Partial | status, `assets`, `assetWatch`, `perimeter` and notices with `enablingTool`; naive countdown and sparse `assets` rows (FENCE-08); pasture refusal unsigned (FENCE-09) |
| Settled & durable | Yes | single NAV pricer inside `structures`; one failure write-down; repair restores; `assertInfrastructureState` in `assertStateInvariants`; state persists on `extendedSystems.infrastructure` |
| Repeatable & economical | Tech: partial (overdue clock). Economic: negative (FENCE-01/03) |

## Findings index

| ID | Severity | Summary |
|---|---|---|
| FENCE-01 | High | Annual overdue clock never resets after an on-time inspection; next due date reads 365 days overdue (73% Night risk) |
| FENCE-02 | High | Opening `perimeter_fence` structure and paddock `fenceOk` are parallel fence books, unlinked to the registrable `fence` asset |
| FENCE-03 | High | Fence economics negative: 100,000c + 15,000c/repair vs ≤17.5c/yr expected theft reduction |
| FENCE-04 | Medium | No passive condition decay; healthy fence inspection risk is 0 |
| FENCE-05 | Medium | Completed `construct_infrastructure` order mutates nothing; needs a second repair call |
| FENCE-06 | Medium | Construct path unreachable from opening fleet (no constructor; skid loader 3,000,000c) and not hinted |
| FENCE-07 | Medium | `field.infrastructureServiceFactor` is persisted but has no reader |
| FENCE-08 | Medium | Status `daysUntilDue` naive/clamped; observation `assets` rows omit overdue/enabling/repair fields |
| FENCE-09 | Medium | Pasture refusal does not name the failed asset id or kind |
| FENCE-10 | Medium | Storm pass targets every infrastructure asset; flood exposure can reach 25%, not 15% |
| FENCE-11 | Low | Re-inspecting an already-failed fence can return `OK { failed:false }` while state stays failed |
| FENCE-12 | Low | Localized drift: default-id collision, dispose derate, construct notice stamp, notice-code map, event write-down, RNG year scope |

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

- Every claim is labelled with its evidence class; no `runtime-probed` claim is
  made.
- The prompt's "current implementation notes" were treated as hints only and
  re-checked against the current source.
- No source, test, catalog, config or `lat.md/` file was modified; `prior/` and
  `probes/` were not touched (neither exists in this folder).
