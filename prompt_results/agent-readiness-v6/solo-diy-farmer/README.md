# The solo do-it-yourself farmer (no employees)

Audit report for `prompts/scenario-prompts/04-solo-diy-farmer.md`. Re-derived from current
`src/` and `lat.md/` on 2026-12-28. Source-only audit: no runtime probe was executed, so
nothing below claims that a dispatcher call succeeded at runtime.

## Verdict

**Partially functional.**

- **Technical support:** the solo path is exposed, reachable and wired end-to-end through the
  public tool surface for a one-person crop season (orientation → input acquisition → owner
  work orders → phase/Night settlement → sale → ledger/NAV). Several material defects remain in
  owner-work accounting, paused-order recovery guidance, cancelled-order sunk-cost accounting
  and owner-hour constant drift. One-person capacity is not silently supplemented with phantom
  crew, and the `crewHint` advice is honest (`solo run is viable`).
- **Economic result:** **not demonstrated.** No fixed-seed, no-hire 365-day run reaches a
  positive terminal NAV in the committed artifacts. The shipped no-hire driver
  (`scripted_farm_year`) is unprofitable on seeds 1–3 (`docs/reference/scripted-year-baseline.json`),
  and its recorded `harvestedCropLots` is `0` on all three seeds. That artifact is dated
  evidence, not proof of today's runtime outcome, and it cannot prove persona profitability.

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

## Findings at a glance

| ID | Severity | Summary | Status |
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

