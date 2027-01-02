# pump — FarmBench individual-entity audit

Audit of the `pump` infrastructure asset (a water pump serving irrigation and
stock water; annual due day 110) for `prompts/plan-prompt/infra-07-pump.md`.
Re-derived from the current tree on 2026-12-29. Static, source-first audit: no
`bun test`, no full check chain, no live model provider and no fixed-seed
dispatcher probe were run.

## Fixture (declared, not executed)

| Field | Value |
|---|---|
| Seed | `pump-audit-2026` (fixed, for an authorized follow-up probe) |
| Ruleset | default `resolveRunConfig` (`rulesetId: realism_v1`, no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` (standard opening, field `F-001`, opening `water_system` **structure**, opening `grain_bin` + `silo` assets, no pump) plus one registered `pump` (id `pump-audit`, field scope `F-001`) |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks) |

## Verdict

**Fully functional (post-remediation, 2027-01-02).** Every finding in the
original audit (PUMP-01..PUMP-12) is implemented and verified; see the
[Implementation status](findings-and-fixes.md#implementation-status-2027-01-02)
table and [verification.md](verification.md). Technical support is complete and
the pump is now economical to own: a healthy pump confers a bounded 5% field
infrastructure service uplift (PUMP-03), a failure pauses/refuses in-flight
irrigation (PUMP-02), and the pump/well state is reachable from
`get_water_status` (PUMP-09). The original source-first audit verdict follows
unchanged for provenance.

**Original audit verdict (2026-12-29, pre-remediation): Partially functional.**

- **Technical support: partial.** `pump` is a bound, uniquely identified,
  provider-visible infrastructure kind with a 110-day due day, a 100,000c
  registration basis, seeded inspection risk, a Night failure roll, notices,
  storm/flood damage, observation and a single NAV pricer all wired to live
  callers. A failed pump really does zero the stock-water service factor and
  blocks new `irrigate_field` / `schedule_irrigation` orders. The loop still
  breaks in several places: the annual overdue clock never resets after an
  on-time inspection and reaches 365+ days overdue by the next year (PUMP-01);
  a pump that fails after an irrigation order was dispatched only emits a
  notice — the order still completes and books water (PUMP-02); there is no
  passive condition decay (PUMP-04); the persisted general field derate is
  unread (PUMP-05); the construct route is idle and unreachable with the
  opening fleet (PUMP-06); status/watch disagree on the countdown (PUMP-07);
  flood exposure can exceed the published 15% cap and storm damage is
  farm-wide (PUMP-08); a healthy pump watch row points at `get_water_status`,
  which exposes no pump state (PUMP-09).
- **Economic result: not viable on source-derived arithmetic (not re-probed).**
  Registration is 100,000c and repair is 15,000c. With no pump at all the
  service factors are already 1, so a healthy pump provides **zero** marginal
  irrigation or stock-water service; a pump only adds capex and failure risk.
  The rational policy is never to register a pump and to `dispose` one if it
  exists (PUMP-03).

## Evidence classes used

- `source-verified` — read from the current `src/` / `lat.md/` tree in this pass.
- `committed-artifact` — existing tests or committed reports (not re-executed).
- `runtime-probed` — **none** in this pass (no operator authorization).
- `historical` — prior audit or changelog statement only.

## Key evidence matrix (entity summary)

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | one registry entry per tool; register/inspect/repair phase `M/A/E`, status phase `*`; provider-visible; no placeholder/shadow; no `available`/`prerequisite` predicate |
| Reachable | Yes | no opening prerequisite; no certification or capacity gate; callers cannot set `conditionPct`, `dueDay`, `repairCostCents`; inspection needs a run seed (supplied by the dispatcher) |
| Executed | Partial | register/inspect/repair/status/protect/dispose handlers live; `advanceInfrastructureNight` runs from `runNightAutomations` on the scheduler Night; construct completion is inert and needs a second `repair_infrastructure_asset` call (PUMP-06) |
| Effective | Partial | failed pump zeroes stock water (`waterSystemStatus`) and blocks new irrigation orders (`assertIrrigationOrderGates`); an in-flight irrigation order is not blocked (PUMP-02); `field.infrastructureServiceFactor` is written but unread (PUMP-05) |
| Observable & recoverable | Partial | status, `assets`, `assetWatch`, notices with `enablingTool`; naive `daysUntilDue` and sparse `assets` rows (PUMP-07); pump watch row points at a tool that shows no pump (PUMP-09) |
| Settled & durable | Yes | single NAV pricer inside `structures`; one `failed` write-down; repair restores; `assertInfrastructureState` in `assertStateInvariants`; state persists on `extendedSystems.infrastructure` |
| Repeatable & economical | Tech: partial (overdue clock, no wear). Economic: negative (PUMP-01/03/04) |

## Findings index

| ID | Severity | Summary |
|---|---|---|
| PUMP-01 | High | Annual overdue clock never resets after an on-time inspection; next year reads 365+ days overdue |
| PUMP-02 | High | Pump failure after dispatch does not block an active irrigation order (notice only) |
| PUMP-03 | High | Negative economics: no pump already means full service; a pump adds capex + failure risk only |
| PUMP-04 | Medium | No passive condition decay; an on-time pump at 100% never degrades |
| PUMP-05 | Medium | `field.infrastructureServiceFactor` is persisted but has no live reader |
| PUMP-06 | Medium | Construct route idle/reachable only after buying a 3,000,000c loader; completion needs a second tool call |
| PUMP-07 | Medium | `get_infrastructure_status.daysUntilDue` is naive; observation asset rows omit overdue/repair/enabling |
| PUMP-08 | Medium | Flood exposure can reach 25% (not 15%); storm/flood damage targets every asset farm-wide |
| PUMP-09 | Medium | Healthy pump asset-watch rows point at `get_water_status`, which hides pump state |
| PUMP-10 | Low | Low-condition stock-water failure not attributed to the pump; water pump scope ignores `fieldId` |
| PUMP-11 | Low | Inspection RNG key omits `yearIndex`, so the same day-of-year repeats the draw each year |
| PUMP-12 | Low | Default-id collision; `dispose_infrastructure_asset` skips derate; two notice codes unmapped |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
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

## Method

- Evidence classes: `source-verified` for all checks in this pass; no
  `runtime-probed` claims were made.
- Every stage traces `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`
  → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/NAV → invariants.
- Every `src/...ts#symbol` and `lat.md/...` reference was checked against the
  current tree.

