# Stage 6 — Mitigation

The agent has two plausible mitigations: switch to winter-grade diesel, or avoid cold-season work. Both are reachable through the public tool surface and both genuinely change outcomes — but winter grade is free, has a stamping bug on delivered fuel, and there is no engine-warming or block-heater action. The persona's "warm, refuel, or avoid cold starts" is only partly supported.

## What works

- `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:173-395`) accepts `grade: 'summer' | 'winter'` and `source: 'yard' | 'pump'`, validates both, and stamps `winterDiesel: grade === 'winter'` on the machine at `:269` (pump) and `:340` (yard with on-hand stock). It draws down real diesel inventory FIFO, posts a ledger entry, and can schedule a next-morning delivery with bulk discounts (`:293-393`, `:453-533`). [[lat.md/machinery-labor#Fuel and logistics]]
- Winter diesel genuinely clears the risk: `machinery-system.ts:126` checks `machine.winterDiesel !== true`, and `applyFuelColdNotice` skips winter-fuelled machines (`:750-754`). `coldStartFailureRisk(true, true)` returns 0 (`machinery.ts:641-648`). [[lat.md/tool-domains#Schema fallbacks]]
- A dry tank is real: burn debits `fuelTankL` (`machinery-system.ts:160-171`) and a shortfall pauses the work order with reason `'machine refuel — tank dry'` (`:189-201`), so refuelling is genuinely necessary to keep machines working in any season.
- Repair is a working recovery (stage 4): `repair_machine` posts costs and restores condition, `activate_work_order` resumes the paused order. [[lat.md/tool-catalog#Machinery and labor]]
- The provider-facing fallback schema for `refuel` exposes `grade`, `litres`, `machineId`, `source` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.refuel`), so a native tool caller can actually send the mitigation arguments. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **Winter fuel is free.** `refuel` prices winter and summer identically: `fuelDeliveryCostCents(litres)` (`machinery.ts:573-580`) has no grade parameter, and the pump branch uses the same `DIESEL_PRICE_CENTS_PER_L + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (`machinery-logistics.ts:234-236`). There is no cost/benefit decision, so "cold readiness" costs nothing and cannot be a competitive edge.
- **Delivered-fuel grade is silently dropped.** In the yard path `winterDiesel` is stamped only under `...(fromYard > 0 ? { winterDiesel: grade === 'winter' } : {})` (`machinery-logistics.ts:340`). If the yard has no diesel on hand and the fill comes entirely from a next-morning delivery, `fromYard === 0` and the machine keeps its previous grade (default summer) even though the agent asked for winter. The grade also defaults to `'summer'` when omitted (`:198`), so an agent that simply refuels without specifying grade makes the risk latent.
- **No warming action exists.** The tool inventory contains `winterise_irrigation` (water systems) but no `warm_engine`, `block_heater`, or machine-specific winterise tool. Avoidance (not activating winter work) is costless because the hazard only fires on a working tick (stage 3), so the optimal strategy is "do nothing in winter" rather than invest in cold readiness.
- **No mitigation feedback.** After refuelling, `get_machinery_status` shows `winterDiesel: true` (`tools/registry/machinery.ts:212`) but not the resulting risk reduction or the cold-risk number, so the agent cannot verify its decision changed an outcome except by waiting for no breakdown. [[lat.md/tools#Observations]]

## How to fix

- Add a graded price to winter diesel (catalog-backed cents/L premium) in `fuelDeliveryCostCents` / the pump branch, and publish it in `get_machinery_status`.
- Fix `machinery-logistics.ts:340`: stamp `winterDiesel: grade === 'winter'` whenever any fuel is added, and stamp the arriving lot's grade when `deliverDueFuel` (`machinery-system.ts:407-483`) lands a delivery.
- Add a bounded `warm_engine` / `preheat_machine` action that clears cold-start risk for the current day at a fuel or labour cost, giving the agent an active mitigation beyond fuel switching.
- Return `coldStartRiskPctBefore/After` from `refuel` and expose `fuelGrade`, `inFuelRegime`, and `freezing` in `get_machinery_status`.

## Evidence

Source-verified: `tools/registry/machinery-logistics.ts:173-395, 340, 453-533`; `engine/machinery.ts:573-580, 641-648`; `engine/machinery-system.ts:124-130, 160-201, 407-483, 750-754`; `tools/input-schema-fallbacks.json:tools.refuel`; `tools/registry/machinery.ts:185-216`. Runtime probe unavailable (environment EIO), see folder README.
