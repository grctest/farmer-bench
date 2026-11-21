# Maintenance-shop farmer — agentic readiness audit (v3)

## Scope

This folder audits FarmBench for one narrow persona: a **preventive-maintenance manager** whose edge is uptime per dollar — ordering parts with lead times, scheduling service before breakdowns, and running priced repair jobs through a throughput-limited shop. The question is whether this shop tech tree works end-to-end through the public tool surface over a 365-day season, not whether the whole farming life works (`prompts/45-maintenance-shop-farmer.md` §1, §5). Machine trading, custom-work sales, crop planning, marketing, home life, and succession are out of scope except where a maintenance decision changes them.

This is a **fresh re-analysis** of the current tree. No `agent-readiness/maintenance-shop-farmer/` or v2 folder exists for this scenario, so every finding below is derived directly from current source and current fixed-seed probes rather than copied from an earlier audit.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/machinery-labor`, `lat.md/finance`, `lat.md/scoring`, `lat.md/scheduler`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/simulation`, `lat.md/agent-readiness`, and `lat.md/validity-evidence`.
- Adopted the persona and used the public dispatcher with fixed seed `1`: `createRun` → `createSession` → `invokeTool` (no live model provider). All probes live in `/tmp/opencode/probe-maintenance-shop-farmer*.ts`.
- Traced all seven stages in §3 of the prompt: orientation, parts, scheduling, repair jobs, breakdown avoidance, value effects, and profit.
- Verified every claim against the source files named in §4 of the prompt and cited current `src/` paths, symbols, and line numbers. No source, `lat.md/`, or other folders were modified.

## Fresh bottom line

The shop is **wired, reachable, and state-mutating, but it is not an uptime engine**. Parts ordering, lead times, bay-hour gating, readiness gating, ledger postings, and condition restoration all execute through `manage_shop` on seed 1. What breaks the persona is that a shop job is a **bookkeeping timer, not downtime**: the machine is never grounded, the service interval is never reset, and the quote is taken from the *current* resale value instead of the stable full-condition basis. A repair therefore mints NAV on a low-condition machine and leaves the breakdown drivers intact. The one genuinely real preventive action, `schedule_maintenance`, also restores full condition at a cost derived from the depreciated resale value, minting more NAV. A fixed-seed year still loses about $58k; the shop changes that margin only through condition-value arbitrage, not through avoided downtime.

What works **now** (probe-confirmed on seed 1):

- `manage_shop` is registered once in `src/farmbench/tools/registry.ts:76,114`, declared for phases `M/A/E`, and its generated schema exposes `action`, `partId`/`part_id`, `quantity`, `machineId`/`machine_id`, `jobId`/`job_id` (`src/farmbench/tools/input-schema-fallbacks.json`).
- `orderParts` charges cash, books a `repairs`/`cash` ledger pair, and stamps a lead-day arrival (`src/farmbench/engine/shop.ts:119-174`); probe: `oil_filter` ×2 (5,000c, day 3) and `drive_belt` ×1 (4,000c, day 4) became on-hand only after their ETA, with `INSUFFICIENT_INVENTORY` before arrival.
- `openRepairJob` enforces parts on hand and a 16-hour bay cap: four 4-hour jobs succeeded, the fifth returned `CAPACITY_EXCEEDED` (`src/farmbench/engine/shop.ts:219-283`).
- `completeRepairJob` refuses before readiness (`NOT_READY`) and afterwards applies the real `repairMachine` gain: utility tractor condition 65→85, resale 1,170,000→1,530,000c (`src/farmbench/engine/shop.ts:285-315`).
- `shopAlerts` is wired into `buildObservation` (`src/farmbench/engine/observe.ts:936`) and into `manage_shop due`; `get_machinery_status` publishes condition, `hoursUntilService`, `grounded`, `readyTick`, and `partsStatus` (`src/farmbench/tools/registry/machinery.ts:140-215`).
- Upkeep mutation is reachable: `defer_upkeep` and `complete_upkeep` changed item status and posted 9,700c (7,200c labour + 2,500c materials) on seed 1.

What is broken or missing **now**:

1. **Shop quote uses the depreciated basis (NEW, High).** `src/farmbench/engine/shop.ts:251` passes `machine.resaleValueCents` to `repairQuoteCents`, unlike `src/farmbench/tools/registry/machinery-repair.ts:174-178`, which passes `fullConditionValueCents(machine)`. Probe: quote 234,000c for a +20-point gain that adds 360,000c of resale — a **+126,000c NAV mint** from one repair.
2. **Shop downtime is cosmetic (NEW, High).** `completeRepairJob` never sets `outOfService`/`readyTick`; the machine stays schedulable during the 1-day job. `repairDowntimeDays` is called with hard-coded `partsInStock: true, peakSeason: false, express: false, vendor: 'yard'`, so downtime is always 1 day (`src/farmbench/engine/shop.ts:244-250`, `:302-306`).
3. **Shop repair never resets the service interval (NEW, High).** `repairMachine` does not touch `lastServiceEngineHours`; only `runScheduledMaintenance` does (`src/farmbench/engine/machinery-system.ts:904-909`). After a shop repair, `maintenanceDue` still shows service due and `machineryNeglectUpliftPct` still inflates breakdown odds.
4. **Scheduled service also mints NAV (NEW, Medium).** `runScheduledMaintenance` restores condition to 100 via `repairMachine(..., 0)` at `machineMaintenanceCostCents` = 2% of current resale + 12,000c. Probe: at condition 85 it charged 42,600c for +270,000c of resale (`+227,400c` NAV).
5. **Orientation is split and partly blind (NEW, Medium).** `get_machinery_status` omits parts and jobs; `manage_shop due` reports only a boolean `overdue`, not hours remaining; observation carries only `shop:due:`/`shop:ready:` alerts with no `enablingTool`; parts lines keep a stale `arrivesDay` after delivery.
6. **Upkeep debt is invisible and inert in standard runs (NEW, Medium).** `get_upkeep` returns only `reserveCents` outside `realism_v1` (`src/farmbench/tools/registry/finance.ts:755-763`), and `machineryLedgerDebtPoints` returns 0 outside `realism_v1` (`src/farmbench/engine/machinery-system.ts:769-775`).
7. **Lay-up notices are realism-only (NEW, Medium).** `applyMachineLayUp` early-returns unless `realism_v1` (`src/farmbench/engine/machinery-system.ts:805-807`), so a default-seed shop season never sees `MACHINE_LAY_UP_NOTICE`.
8. **Bay capacity is a fixed ceiling (NEW, Low).** `DEFAULT_SHOP_BAY_HOURS = 16` and 4 hours per job allow at most four concurrent jobs; no tool expands `bayHours` (`src/farmbench/engine/shop.ts:30-32`).
9. **Cold-start helper is unwired (NEW, Low).** `coldStartFailureRisk` has no live caller; the live effect is a 5% additive hazard in `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:64,121-129`).
10. **No profitability floor (still-open, external data).** Probe: 401-day baseline profit −5,852,479c; one-repair run −5,771,622c. The +80,857c gap is NAV-value arbitrage, not uptime.

Cross-cutting facts re-verified: `orderParts` and `openRepairJob` post balanced `repairs`/`cash` entries through `postLedgerEntry` (`src/farmbench/engine/shop.ts:97-116`); machine resale is the NAV input (`src/farmbench/engine/scoring.ts:172-174`); the shop seam is optional and canonically absent until first use (`src/farmbench/engine/shop.ts:56-68`); `buyMachine`/`sellMachine`/`leaseMachineCostCents` are intentionally unwired helpers (`src/farmbench/engine/equipment-acquisition.ts:1-51`), so the shop path is independent of trading.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| MSH-01 | High | NEW | Shop repair quote uses current resale instead of `fullConditionValueCents`; +126,000c NAV mint on seed 1. |
| MSH-02 | High | NEW | Shop repair downtime is a readiness timer only; machine is never grounded or removed from capacity. |
| MSH-03 | High | NEW | Shop repair does not reset `lastServiceEngineHours`; service-due and neglect uplift survive the job. |
| MSH-04 | Medium | NEW | `runScheduledMaintenance` restores full condition at a depreciated-basis price; +227,400c NAV mint. |
| MSH-05 | Medium | NEW | Orientation split: parts/jobs absent from `get_machinery_status` and observation; `due` lacks hours; stale ETA lines. |
| MSH-06 | Medium | NEW | Upkeep debt hidden and inert in `standard`: `get_upkeep` shows only reserve, debt uplift is realism-gated. |
| MSH-07 | Medium | NEW | Lay-up notices and odometer are `realism_v1`-only; standard shop season has no lay-up signal. |
| MSH-08 | Low | NEW | Fixed 16 bay-hours / 4h per job caps concurrent repairs at four with no upgrade tool. |
| MSH-09 | Low | NEW | `coldStartFailureRisk` is an unwired helper; live cold-start effect is `COLD_START_UPSET_PCT` additive hazard. |
| MSH-10 | High | still-open (external data) | 365-day margin stays near −$58k; shop changes profit only by condition-value arbitrage, not uptime. |
| MSH-11 | Info (n-a) | verified working | Parts with ETAs, cash/ledger postings, on-hand and bay gates, readiness gate, real condition gain, schema exposure. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — what the agent can see: machinery status, shop status/due, observation alerts, schema exposure.
- [stage-2-parts.md](stage-2-parts.md) — `SHOP_PARTS`, lead times, cash and ledger effects, on-hand gating of throughput.
- [stage-3-scheduling.md](stage-3-scheduling.md) — `maintenanceDue`, shop alerts, `schedule_maintenance`, lay-up notices, upkeep deferral.
- [stage-4-repair-jobs.md](stage-4-repair-jobs.md) — bay hours, quote math, downtime, readiness, condition gain on completion.
- [stage-5-breakdown-avoidance.md](stage-5-breakdown-avoidance.md) — wear accumulation, hazard rolls, grounding, cold-start risk, what maintenance actually changes.
- [stage-6-value-effects.md](stage-6-value-effects.md) — stable full-condition basis, NAV treatment, repair and resale arbitrage.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day outcome, preventive spend vs deferred repair, calibration gap.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **High** — breaks the persona's core edge or mints/ destroys NAV through a wrong mechanic; fix before the shop can be trusted.
- **Medium** — a reachable path is hidden, inert in the default ruleset, or materially mispriced; fix for a coherent season.
- **Low** — cosmetic, capped, or documentation-level mismatch; fix for polish.
- **Info (n-a)** — verified working behavior recorded for completeness, not a defect.
- **Status** — `NEW` (no v1/v2 precedent), `still-open` (requires external economic data or a product decision), or `verified working`.
