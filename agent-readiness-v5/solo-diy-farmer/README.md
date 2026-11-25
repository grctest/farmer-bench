# Solo DIY farmer — source-only readiness audit (v5)

## Verdict

**NOT FULLY FUNCTIONAL as a strict, profitable 365-day solo benchmark.** The owner-only operational loop is exposed and can reach real crop/livestock lots and cash, and the committed scripted-year artifact records completed runs with zero hiring. However, current source still permits machine-capability, injury-capability, operator-identity, and horizon bypasses; owner labor and hazardous exposure are not accounted for truthfully; and the committed seed-1 year is unprofitable. The shipped driver also depends materially on caller-priced ancillary income and binds harvest work to the wrong machine.

This report is **source-only**. No tests, Bun/Node commands, CLI commands, scripts, runtime probes, shell commands, or live providers were run. The only runtime evidence used is already committed in `docs/reference/scripted-year-baseline.json`; it was read, not recomputed.

## Scope and persona

- Owner-only (`W-owner`); no `hire_worker`, `assign_task`, `delegate_work_order`, or `hire_contractor` in the persona run.
- `hire_contractor` is audited as a boundary: source exposes it by default, `runConfig.allowExternalLabor:false` can disable it, and several exposed contractor paths are not functional.
- In scope: public schemas/registration/availability, dispatcher routes, state mutation, scheduler/capacity, Night settlement, observation, invariants, economics, and 365-day feasibility for all seven section-3 stages.
- Out of scope: household draw, illness narrative, retirement, succession, and foreman management. Owner injury/fatigue are considered only as operational capacity and tool-availability constraints.

## Method

1. Read every non-test Markdown file directly under `lat.md/`, plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/`.
2. Performed original current-source tracing before consulting `agent-readiness-v4/solo-diy-farmer/`; v3/v2 were then used only to preserve finding IDs and history.
3. Traced every section-3 stage through the registry, dispatcher, engine mutation, scheduler, Night systems, observation, invariants, and scoring.
4. Re-statued prior findings as FIXED, PARTIAL, still-open, NEW, or REGRESSED using exact current evidence.
5. Replaced the incomplete v5 report. Its `/tmp` probe claims, mirror/test counts, and uncommitted no-off-farm run are not treated as evidence under the operator's source-only rules.

## Committed runtime artifact

`docs/reference/scripted-year-baseline.json` records:

| Seed | Opening NAV | Terminal NAV | Profit | Profitable | Harvested crop lots |
|---|---:|---:|---:|---|---:|
| 1 | 21,134,000¢ | 20,663,327¢ | **−470,673¢** | false | 1 |
| 2 | 21,134,000¢ | 22,017,993¢ | +883,993¢ | true | 1 |
| 3 | 21,134,000¢ | 22,645,275¢ | +1,511,275¢ | true | 1 |

The driver source uses `W-owner`, never hires or delegates, and requests 8,500¢/day of ancillary custom-work income. The artifact does not break out realized ancillary income, machine-specific fuel, or a farm-only profit subtotal, so it cannot establish strict crop/livestock profitability.

## Severity counts

| Severity | Count |
|---|---:|
| Critical | 1 |
| High | 8 |
| Medium | 9 |
| Low | 2 |
| **Total open findings** | **20** |

## Top open issues

1. **F01 — Critical — strict solo profit is not established:** seed 1 loses 470,673¢; the reference includes ancillary income and economically incorrect machine binding.
2. **F02 — High — machine capability/fuel integrity:** the shipped driver can harvest with the utility tractor because another fleet item is harvest-capable; attachments count as machine slots.
3. **F03/F04 — High — injury and operator gates are bypassable:** generic activation/resume paths ignore `blockedCapabilities`, and `resume_work_order` accepts an unknown operator that the scheduler treats as qualified.
4. **F05 — High — terminal horizon guard is incomplete:** `advance_one_day` is not final-only in batches and has no at-terminal guard; `end_phase {wake_in_days:1}`, zero-remaining sleep clamps, and budget auto-close can move past `horizonEndAbsoluteDay` when invoked at the terminal boundary.
5. **F06/F07 — High — owner labor and exposure are mis-accounted:** direct chores bypass hours, field hours are a fixed two per order-phase, `heroScheduleDetected` has no production caller, and queued hazardous work never records exposure.
6. **F08/F17 — High/Medium — economics are caller/configuration distorted:** ancillary income is caller-priced and does not consume owner hours; starting annual rent is multiplied by `0.12`.

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Observation, alerts, deadlines, payable wall, capacity discovery |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Inputs, machinery purchase/lease, contractor boundary |
| [stage-3-work-orders.md](stage-3-work-orders.md) | Work orders, owner operator, qualification, rounds, capacity |
| [stage-4-daily-life.md](stage-4-daily-life.md) | Fatigue, exposure, injury, blocked capabilities |
| [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md) | Day stepping, sleep, Night settlement, carry-over |
| [stage-6-production-and-sale.md](stage-6-production-and-sale.md) | Crop/egg production, inventory, cash settlement |
| [stage-7-profit.md](stage-7-profit.md) | 365-day NAV and solo economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, prior-status crosswalk |
| [verification.md](verification.md) | Evidence classes, source-only limits, removed stale claims |

## Status vocabulary

- **FIXED** — prior defect is closed in current source.
- **PARTIAL** — the core path works, but a material residual remains.
- **still-open** — the prior defect remains.
- **NEW** — first identified in this audit.
- **REGRESSED** — a previously fixed defect has returned.
