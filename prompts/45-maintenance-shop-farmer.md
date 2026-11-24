# Prompt: The maintenance-shop farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a preventive-maintenance manager** whose edge is uptime per dollar — ordering parts with lead times, scheduling service before breakdowns, and running priced repair jobs through a throughput-limited shop. The purpose is to find out whether this narrower shop tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Shop/parts/preventive maintenance, Machinery wear, Acquisition and auctions, Fuel and logistics.
- `lat.md/finance.md` — Ledger postings for parts, repairs, and upkeep.
- `lat.md/scoring.md` — NAV treatment of machine condition and resale basis.
- `lat.md/scheduler.md` — Capacity and downtime interplay with work orders.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — machinery/shop tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a shop-run fleet is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this always-ready fleet and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent orders parts ahead of need, schedules service at intervals, opens repair jobs constrained by parts and bay hours, and keeps machines out of breakdowns during windows. It does not trade machines, hire crews, or market grain — shop discipline is the whole edge, and unlike equipment traders it tests maintenance rather than acquisition.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_machinery_status`; does the agent see condition, service due, parts on hand, and open jobs?
2. **Parts** — ordering common parts with delivery days and costs, stock effects on job throughput.
3. **Scheduling** — service-interval and inspection-due work listed before failure, lay-up notices.
4. **Repair jobs** — opening jobs gated on parts and bay hours, downtime and quote math, condition gain on real completion.
5. **Breakdown avoidance** — wear accumulation, breakdown hazard rolls, grounded machines, cold-start risk.
6. **Value effects** — stable full-condition value basis for resale and repair quotes, so fixing low-condition iron cannot compound NAV.
7. **Profit** — does a fixed-seed 365-day year reward preventive spend and punish deferred repairs through uptime and cost, or is the shop cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a ready fleet. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/shop.ts#` (`orderParts`, `maintenanceDue`, `openRepairJob`, `completeRepairJob`), `src/farmbench/tools/registry/shop.ts#shopToolEntries` (`manage_shop`).
- `src/farmbench/engine/machinery.ts#` (`MACHINE_SERVICE_INTERVAL_HOURS`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineGrounded`, `coldStartFailureRisk`, `recordMachineDistanceKm`, `MACHINE_SERVICE_DISTANCE_KM`, `fullConditionValueCents`, `machineAgeYears`, `USED_MACHINE_CONDITION`).
- `src/farmbench/engine/machinery-system.ts#` (`createMachinerySystem`, `MACHINE_LAY_UP_NOTICE`), `src/farmbench/tools/registry/machinery-logistics.ts` (`lay_up_machine` now sets `layUpRequested` and lays machines up in `standard` runs), `src/farmbench/engine/upkeep.ts#` (`upkeepTimeWeightedDebtPoints`, `assetDebtHaircutPct`, `deferUpkeepItem`, `completeUpkeepItem`, `dueWindowOpen`, `deferralTradeoff`) — note `applyMachineOdometer` is still `realism_v1`-only and `get_upkeep` returns only the reserve proxy in `standard`, so deferred debt is cosmetic there.
- `src/farmbench/engine/equipment-acquisition.ts#` (`buyMachine`, `sellMachine`, `leaseMachineCostCents`) — only to confirm the shop path is independent of trading.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do due service, parts ETAs, and open jobs surface with enabling tools before a breakdown strands a window?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit machine trading, custom-work sales, crop work planning, or marketing except where a maintenance decision directly changes them. The lens is whether the shop is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/maintenance-shop-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
