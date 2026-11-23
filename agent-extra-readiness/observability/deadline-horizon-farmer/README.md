# Deadline-horizon farmer — readiness audit index

Scope: one narrow systems lens — **do payables, named contract dates and the RMA cutoff enter the agent's deadline slice in time to act?** The audit drove a fixed `--seed 1` season through the public dispatcher tool surface, read the deadlines slice every morning, traced `buildObservation` / `upcomingObligationItems` / `namedDeadlines` and the lease/insurance/contract action handlers, and checked whether deadlines clear after settlement. It does not audit broad farm profitability, nutrient trees, marketing economics or livestock.

The prompt's suspected seam (a 3-day payable window omitting a lease notice or RMA cutoff) was tested and **did not reproduce**: both appear, the lease notice at exactly 60 days out. The real failures are a split named-deadline surface, advisory-only enabling affordances, a broken feedback loop, and a horizon-less RMA entry.

## Probe setup

All observed results below were produced by running the repository through its public tool surface with the working Bun at `/workspace/.tools/bun` (the project declares Bun ≥ 1.3.14; `bun --version` → `1.4.4`). `FARMBENCH_DATA_DIR` was isolated to `/tmp/opencode/probe-observability-05`. No live model provider was invoked; persona probes use `createRun` → `createSession` → `invokeTool` (`get_observation`, `get_upcoming_obligations`, `project_cash_flow`, `enroll_insurance`, `sign_marketing_contract`, `give_lease_notice`, `get_lease_status`, `end_phase`/`end_day`) with `seed: '1'`. Probe scripts lived in `/tmp/opencode/obs05-probe/` (kept small). No report value was hand-authored: every JSON value quoted here was emitted by an actual command/probe run. Other processes may be editing `src/`; no `src/`, `tests/` or `lat.md/` file was modified by this audit.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Harness verify | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, final `day: 2, phase: morning`, state hash `e4f7b0d0…` |
| Orientation / tool exposure | `orient.ts` (createRun→createSession→invokeTool) | `get_observation` registered + in morning; `ok:true`; 32 keys; day-1 deadlines: lease_rent(0), 2 filings(14,30), labour(59), RMA cutoff(343); `get_upcoming_obligations` ok, `project_cash_flow` ok |
| Window check | `upcomingObligationItems(state, 3\|30\|60)` | counts `1/1/1`, kinds `['lease_rent']`, `horizonDays` echoed 3/30/60 |
| 365-day trace | `trace.ts` (1460 ticks, `end_phase`/`end_day`) | final `{yearIndex:1,day:1,ticks:1460}`; `lease_notice` first day 125 @ 60; RMA present all days (max 343, min -21); 10 named kinds; `HORIZON_VIOLATIONS: 0` for other kinds; 23 public-tool confirmations |
| Insurance action | `action3.ts` | `enroll_insurance` ok, `POL-1`; sales_closing @ day 69 (5), acreage_report @ 140 (56), premium_due @ 191 (36), all `enablingTool:null`; lease notice terminated agreement by day 186 |
| Contract action | `contract2.ts` | `sign_marketing_contract` ok, `FWD-0-1-0001`, deliveryDay 200; `contract_delivery` first seen day 145 @ 55 days |
| Feedback | `feedback.ts` | day 126 `give_lease_notice` ok, `filedDay:126`, `timely:true`, `noticeFiledDay:null→126`; deadline before/after identical (`daysUntil:59`, `enablingTool:null`) |
| Backdate / reflection | `action2.ts`, earlier `filedDay:1` probe | day 125 `give_lease_notice` → `PHASE_NOT_ALLOWED` (reflection); explicit `filedDay:1` → `ok:true, timely:true` |
| Overdue | `overdue.ts` (injected overdue obligation + scheduled) | `upcomingObligationItems(state,60)`: `overdueCents:0`, `ids:[]`; observation slice showed them at daysUntil -9/-8 |
| Divergence | `diverge.ts` | `ONLY_IN_TOOL:['fsa_election']`; `ONLY_IN_OBS:[lease_rent, insurance_sales_closing, property_tax_installment_1, rma cutoff, labour_filing]` |
| Enabling tools | `tools.ts` | 16 deadline-named/enabling tools all `REGISTERED` |
| Schemas | `schema2.ts`, `schema3.ts` | `give_lease_notice` provider schema has `leaseId`/`lease_id` but no `filedDay`; fallback has neither |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — observe tool registration, dispatch routing, fixed-seed callability.
2. [Obligation source](02-obligation-source.md) — what `upcomingObligationItems` returns in its window.
3. [Payable window](03-payable-window.md) — the 3-day near-term horizon vs the 14-day runway and 60-day named horizon.
4. [Named deadlines](04-named-deadlines.md) — contract, lease, insurance and RMA 60-day foresight (and the second, divergent helper).
5. [Deadline slice](05-deadline-slice.md) — how `buildObservation` merges horizons and the RMA filter bypass.
6. [Action](06-action.md) — enabling tools, real settlement, reflection block and backdating.
7. [Feedback](07-feedback.md) — whether discharged obligations leave the slice.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — two divergent named-deadline helpers: the always-on observation omits FSA dates, the opt-in tool omits lease/RMA/contract/tax deadlines (F1).
2. **High** — the key named deadlines are advisory-only: `lease_notice`, `contract_delivery` and insurance policy dates carry `enablingTool:null` (F2).
3. **High** — the lease-notice deadline never clears after a successful, timely `give_lease_notice` (F3).

Top finding one-liner: **the deadline slice is a live, 60-day-correct visibility signal for lease/RMA/contract dates, but it is split across two inconsistent helpers and carries no enabling tool for the actions it advertises.**

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/tools.md#Observations`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/finance-night.md#Tax and obligations`, `lat.md/land-water.md#Leases`, `lat.md/information-programs.md#Information, programs, and insurance`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Money and risk`, `lat.md/simulation.md#Phase clock`, `lat.md/design-decisions#Determinism first`, `lat.md/glossary.md#Simulation terms`.
