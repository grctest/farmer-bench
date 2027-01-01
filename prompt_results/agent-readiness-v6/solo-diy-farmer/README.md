# The solo do-it-yourself farmer (no employees)

Audit report for `prompts/scenario-prompts/04-solo-diy-farmer.md`. Re-derived from current
`src/` and `lat.md/` on 2026-12-28. Source-only audit: no runtime probe was executed, so
nothing below claims that a dispatcher call succeeded at runtime.

## Verdict

**Technical support: implemented and verified. Economic result: blocked by the environment runtime limit.**

- **Technical support:** the solo path is exposed, reachable and wired end-to-end through the
  public tool surface for a one-person crop season (orientation → input acquisition → owner
  work orders → phase/Night settlement → sale → ledger/NAV). The re-derived defects are fixed
  and covered by regressions: owner-hour cap/budget fields are published by `get_owner_status`,
  paused owner-exhaustion guidance names owner rest (`advance_one_day`) rather than crew-only
  tools, field work is attributed at actual `lastProgressHours` instead of a flat 2 h, cancelled
  orders book the engine's non-zero sunk cost, every owner-hour gate reads the single 12 h
  catalog ceiling, `heroScheduleDetected` is read by the owner status payload, and the shipped
  scripted planting path accepts its `trafficOverride` argument so it is no longer rejected by
  the closed provider schema. One-person capacity is not silently supplemented with phantom
  crew, and the `crewHint` advice is honest (`solo run is viable`).
- **Economic result:** **not demonstrated.** No fixed-seed, no-hire 365-day run reaches a
  positive terminal NAV in the committed artifacts. The committed reference artifact
  (`docs/reference/scripted-year-baseline.json`) predates the current driver and reports
  `harvestedCropLots: 0` on seeds 1–3. A regenerated no-hire reference year is blocked here
  because a single seed exceeds the 180 s command budget (exact command and output recorded in
  `findings-and-fixes.md`); the schema defect that stopped the scripted year before harvest was
  fixed and verified.

## Persona protocol (recorded, not runtime-probed)

| Knob | Value |
|---|---|
| Fixed seed | `"1"` (the seed the committed reference sweep uses; seeds 2 and 3 are the alternate controls) |
| Ruleset | `standard` (difficulty never alters rules or scoring) |
| Opening scenario | default `standard` opening state from `createRun` / `buildStartingState` (no `allFields` scripted shortcut assumed for the persona) |
| Horizon | 365 days × 4 phases = 1460 ticks (one crop year), then a repeat cycle to verify rollover |
| Delegation | none: no `hire_worker`, no `assign_task`, no `delegate_work_order`, no `hire_contractor` |

Evidence classes used in this report:

- **source-verified** — read directly from the current tree.
- **committed-artifact** — a checked-in JSON/evidence file; dated, not re-run here.
- **runtime-probed** — none: no dispatcher probe was authorised or executed.
- **historical** — prior report claims referenced only as leads.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-acquisition.md](stage-2-acquisition.md)
- [stage-3-work-execution.md](stage-3-work-execution.md)
- [stage-4-daily-life-loop.md](stage-4-daily-life-loop.md)
- [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md)
- [stage-6-production-and-sale.md](stage-6-production-and-sale.md)
- [stage-7-profit.md](stage-7-profit.md)

## Findings at a glance (current state, 2026-12-31)

| ID | Severity | Summary | Status |
|---|---|---|---|
| SOLO-01 | High | No fixed-seed no-hire profitable margin; committed baseline is unprofitable on seeds 1–3; scripted planting schema defect fixed, artifact regeneration runtime-blocked | Blocked (artifact regeneration); root cause implemented and verified |
| SOLO-02 | Low | `get_owner_status` now publishes owner-hour cap/budget/used/remaining | Implemented and verified |
| SOLO-03 | — | Validated enabling-tool references at the attribution choke | Resolved (source-verified) |
| SOLO-04 | High | Solo-owner exhaustion pause guidance now names owner rest (`advance_one_day`) and never crew-only tools | Implemented and verified |
| SOLO-05 | High | Owner-hours seam now books actual `lastProgressHours` per progressed order and clamps dispatch to the daily cap | Implemented and verified |
| SOLO-06 | Medium | Auto-cancel `sunkCostCents` comes from the engine's `resumeCancelSunkCostCents` producer and is non-zero | Implemented and verified |
| SOLO-07 | Medium | Owner-hour ceiling is the single catalog-derived 12 h band across every gate | Implemented and verified |
| SOLO-08 | Low | `heroScheduleDetected` is read by `ownerStatusPayload` and published as `heroSchedule` | Implemented and verified |

## Pre-remediation snapshot (2026-12-28 audit)

The audit's original verdict was **Partially functional** with the findings table below; its
evidence is preserved here rather than rewritten.

| ID | Severity | Summary | Status at audit |
|---|---|---|---|
| SOLO-01 | High | No fixed-seed no-hire profitable margin; committed baseline is unprofitable on seeds 1–3 | Open |
| SOLO-02 | Low | `get_owner_status` omits owner-hours cap/remaining; only observation and `get_action_capacity` publish them | Partially resolved |
| SOLO-03 | — | Validated enabling-tool references at the attribution choke | Resolved (source-verified) |
| SOLO-04 | High | Solo-owner exhaustion pause guidance names crew-only tools (`rest_worker` / `delegate_work_order`) | Open |
| SOLO-05 | High | Owner-hours seam under-accounts real field hours; the 10 h/12 h owner budget is binding-only | Open |
| SOLO-06 | Medium | Auto-cancel `sunkCostCents` is hard-coded to 0 and no engine caller computes a non-zero value | Open |
| SOLO-07 | Medium | Owner-hour ceiling constants diverge (hard-coded 16 h vs `OWNER_OPERATOR_BANDS.maxHoursPerDay` 12 h) | Open |
| SOLO-08 | Low | `ownerWorkOutcome` / `heroScheduleDetected` are exported with no live engine caller | Open |

## Method

- Re-derived every cited symbol from current `src/` before consulting any prior audit; prior
  reports were used only as leads.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` →
  handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`; did not run `bun test` or the
  full check chain; did not call a live model provider.
- `prior/` and `probes/` were not touched (neither exists in this folder).

