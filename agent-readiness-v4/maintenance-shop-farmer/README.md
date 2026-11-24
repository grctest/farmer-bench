# Maintenance-shop farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as a **preventive-maintenance manager** — ordering parts with lead times, scheduling service before breakdowns, and running priced repair jobs through a throughput-limited shop. v4 re-derives all v3 findings against current source; `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were consulted so applied fixes are credited, not re-reported as open.

## Scope

- **In scope:** orientation (`get_machinery_status`, `manage_shop`), parts with ETAs, service scheduling/lay-up/upkeep, repair-job gating (parts, bay hours, downtime, quote math, condition gain), breakdown avoidance, stable full-condition value basis/NAV, and season profit.
- **Out of scope (prompt §5):** machine trading, custom-work sales, crop work planning, marketing, household/succession life, except where a maintenance decision changes them.

## Method

1. Read `prompts/45-maintenance-shop-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line.
3. Ran one light fixed-seed probe (`/tmp/opencode/probe-v4-shop.ts`, `createRun({seed:'1'})` → `createSession` → `invokeTool` → `advance_one_day`): ordered parts, opened a repair job, and read machine/workshop state. Confirmed the v3 NAV-mint and cosmetic-downtime defects are gone. Lay-up/upkeep/NAV-attribution claims are **source-verified, runtime not re-probed**.

## Fresh bottom line

The v3 finding that the shop was a bookkeeping timer minting NAV is **fixed**. Probe on seed 1: `utility_tractor_75` condition 65 / resale 702,000c / full-condition basis 1,080,000c; `manage_shop open` quoted **216,000c = 20% of the full-condition basis** (v3 quoted 234,000c from the depreciated resale) and stamped the machine `outOfService:true`, `readyTick:20`, `partsStatus:'in_stock'`, `workshopJobId`, `repairTimeDays:1` — so downtime now actually removes the machine from capacity. Source confirms service jobs reset `lastServiceEngineHours`, and `runScheduledMaintenance` now prices from full-condition value too. `coldStartFailureRisk` has live callers; standard-seed lay-up is reachable via the `lay_up_machine` tool. Reference profit is positive on seeds 2–3 but seed 1 remains unprofitable, with published profitability flags verified bidirectionally against recomputed profit.

**Still open:** `maintenanceDue` still reports only a boolean `overdue` and shop alerts carry no enabling tool (MSH-05 residual); `get_upkeep` and `machineryLedgerDebtPoints` remain `realism_v1`-gated in standard runs (MSH-06); the 16-hour bay cap has no upgrade tool (MSH-08); and event damage still writes condition 0 without recomputing resale while scoring reads raw `resaleValueCents` (MSH-12). Verdict: the shop is now a **real uptime-and-value loop** on seed 1, with observability and default-ruleset seams as the residual gaps.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| MSH-01 | High | FIXED | Shop quote now from `fullConditionValueCents`; probe 216,000c vs v3's 234,000c mint. |
| MSH-02 | High | FIXED | Open job grounds the machine (`outOfService`, `readyTick`, `partsStatus`, `workshopJobId`); probe-confirmed. |
| MSH-03 | High | FIXED | Service jobs reset `lastServiceEngineHours`/`maintenanceScheduled` on completion. |
| MSH-04 | Medium | FIXED | `runScheduledMaintenance` priced from full-condition basis, no NAV mint. |
| MSH-05 | Medium | mostly FIXED | `get_machinery_status` now rich and `shop:service-due` alert added; `due` still boolean-only and alerts lack enabling tools. |
| MSH-06 | Medium | still-open | `get_upkeep`/debt points still `realism_v1`-gated in standard. |
| MSH-07 | Medium | mostly FIXED | Standard-seed lay-up reachable via `lay_up_machine`; odometer still realism-only. |
| MSH-08 | Low | still-open | 16-hour / 4-hour job cap with no upgrade tool (probe `bayHours:16`). |
| MSH-09 | Low | FIXED | `coldStartFailureRisk` now wired into hazard and `get_machinery_status`. |
| MSH-10 | High (design) | PARTIAL | Published flags verified bidirectionally; seed 1 unprofitable, seeds 2–3 profitable. |
| MSH-11 | Info | FIXED | Parts ETAs, ledger postings, gates, condition gain, schema preserved. |
| MSH-12 | Low | still-open | Event damage writes condition 0 without resale recompute; scoring uses raw resale. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Machinery status, shop status/due, observation alerts |
| [stage-2-parts.md](stage-2-parts.md) | Parts, lead times, cash/ledger, on-hand gating |
| [stage-3-scheduling.md](stage-3-scheduling.md) | `maintenanceDue`, shop alerts, scheduled service, lay-up, upkeep |
| [stage-4-repair-jobs.md](stage-4-repair-jobs.md) | Bay hours, quote basis, downtime, grounding, condition gain |
| [stage-5-breakdown-avoidance.md](stage-5-breakdown-avoidance.md) | Wear, hazard rolls, cold-start, what maintenance changes |
| [stage-6-value-effects.md](stage-6-value-effects.md) | Full-condition basis, NAV treatment, arbitrage |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed outcome, preventive spend vs deferred repair |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **High** — breaks the uptime edge or mints NAV through a wrong mechanic; **Medium** — hidden/inert/mispriced path in the default ruleset; **Low** — capped, cosmetic or detail drift; **Info** — verified working.
- Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
