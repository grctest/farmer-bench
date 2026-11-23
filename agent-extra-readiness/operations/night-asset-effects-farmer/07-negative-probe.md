# Stage 7 — Negative probe

## Question

Cut power or let service lapse: does the effect stop, and does wear avoid a double charge?

## Intended contract (docs)

`lat.md/land-water.md#Farm utilities` (line 55): an outage burns generator fuel nightly and stops automation until supply returns. `lat.md/scheduler.md#Capital automation` (line 61): power/service-gated rules emit `no_execution_seam` or `power_unavailable`; a worn-out asset stops until serviced.

## What works

- **Power cut — effect stops, wear stops.** `--seed 1` P2: after `report_grid_outage {days:2}`, two Night passes produced zero feed notices and condition held at `99`; the restored night produced a delivery and one wear point to `98`. P4 E with a standing rule: `power_unavailable` on both paths, no effect, condition `100` unchanged.
- **Service lapse — effect stops, wear stops at zero.** P3 D: condition reached `0` on day 100; days 101–105 produced no feed effect and no further wear. P4 B2 confirmed multi-asset wear remains single-charged. P6's 365-day probe recorded `maxWearInOneNight:1` across all nights.
- **Generator keeps power honest.** P4 F: with a generator installed, an outage still left `powerAvailable:true`, so effects and single wear continued while fuel burned `200→199 L`; when fuel/condition run out, `generatorUsable` (`power-system.ts:33-49`) would flip the gate off. The negative probes therefore show a real, not cosmetic, dependency.

## What is broken or missing for an AI agent

- **The negative result is undifferentiated notice noise.** The agent sees only `AUTOMATION_EXECUTED … power_unavailable` or `… no_execution_seam`; there is no `IRRIGATION_POWER_UNAVAILABLE`-style enabling hint (`refuel_generator` / `buy_automation`), and P4 E showed the power failure reported twice for one asset (finding F7).
- **No signal distinguishes "worn out" from "no work to do".** In P7, 92 nights had wear with no effect notice because the herd head was 0; in P3, nights after condition 0 had no effect and no wear. Both surface as silence or a bare `asset_executed` line, so the agent cannot tell which recovery action (service vs. restock feed vs. restock herd) is needed.
- **Power is restored one step too early for other Night consumers** (finding F5): `advancePowerNight` runs at the end of `runNightAutomations` (scheduler system index 3), before finance-system theft settlement (index 13). On the final outage night, cameras deter theft even though automation was dark. This is a consistency gap in the negative probe's "power is off" guarantee, not a failure of the asset gate itself.

## Fix

1. Emit one structured `POWER_UNAVAILABLE` / `ASSET_WORN_OUT` notice per asset per night with `enablingTool` and asset id (findings F3/F7).
2. Gate wear on effect application so a "no work to do" night does not consume asset life (finding F2).
3. Move `advancePowerNight` after finance settlement so all Night consumers share one power truth (finding F5).

## Evidence citations

`--seed 1` P2 `night2_power_down`/`night3_power_down` (condition `99`, no feed notices) and `night4_power_restored` (`98` + notice); P3 D days 100–105; P4 E/F; P5 `maxWearInOneNight:1`; `src/farmbench/engine/automation.ts:124-149,212-220,258-266,281`; `src/farmbench/engine/power-system.ts#advancePowerNight:108-133`, `#generatorUsable:33-49`; `src/farmbench/engine/finance-system.ts#createFinanceSystem:108`; `lat.md/land-water.md#Farm utilities`, `lat.md/finance-night.md#Transfers and compliance`.
