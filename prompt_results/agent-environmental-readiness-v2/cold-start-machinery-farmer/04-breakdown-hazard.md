# 04 — Breakdown hazard: does the cold risk convert into a breakdown?

**Stage question:** do `breakdownHazard` and `createMachinerySystem` turn a freezing start
risk into a real machine failure (out of service, repair cost, downtime)?

**Evidence classes:** `source-verified` (`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/scheduler/index.ts`),
`runtime-probed` (`probes/probe-cold-start.seed1.out` → `pure.breakdownHazard_cond80_5h`,
`pure.machineBreakdownProbability_base_plus_cold`, plus the mid-order freeze probe recorded in
`03-cold-start-risk.md`).

## The mechanics as written

- `breakdownHazard(machine, hours)` (`src/farmbench/engine/machinery.ts:288`) =
  `min(0.25, 0.01 + 0.15 * (100 - condition)/100 * min(1, hours/10))`. At condition 80 and 5 h
  the runtime value is **0.025**.
- `machineBreakdownProbability(base, {inRegime, neglectUplift, coldRisk})`
  (`src/farmbench/engine/machinery.ts:304`) adds `neglectUplift` and `coldRisk`, capping at
  **0.6**. Base 0.02 + `coldRisk` 0.25 = **0.27** (`runtime-probed`).
- `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:340-520`) computes
  `freezing` at line 375, `coldRisk` at 376 from `coldStartFailureRisk` (or
  `sprayerWaterFreezeRisk`), passes it through `machineBreakdownProbability` at 431, and
  calls `rollBreakdown` at 502. On success it sets `outOfService: true`, `readyTick`,
  `repairTimeDays`, `repairVendor` and a workshop id; the order is paused `machine breakdown`
  (line 617). `coldStartRiskPct` is stamped on the machine at 550/566/572.

So the *shape* of the hazard is correct: a 25-point uplift on every worked freezing tick,
capped at 60 %, persisted on the machine and reflected in repair downtime and parts cost.

## What is actually reachable (runtime)

**None of it.** Two independent gates prevent the `coldRisk` branch from running:

1. **The scheduler pauses first.** `machineCapabilityVerdict`
   (`src/farmbench/engine/scheduler/machine-capability.ts:285-307`) returns
   `COLD_START_REFUSED` whenever the field soil is < 2 °C and the machine has a tank with
   summer diesel. `scheduler/index.ts:1055-1087` re-validates every active order on every tick
   and pauses it. `runtime-probed`: a till order activated at day 200 (soil 15 °C, summer
   diesel) was paused on the first tick after the soil was set to −1 °C, with reason
   `COLD_START_REFUSED:summer diesel cannot start a cold machine`. Condition stayed 55.00, no
   `outOfService`, no `readyTick`, no breakdown notice.

2. **`frozenPaused` skips the wear pass.** `machinery-system.ts:284-309` builds a
   `frozenPaused` set for any order whose field `soilTrafficabilityReason === 'frozen'`
   (soil < 2 °C) and excludes it from `operatingOrder` at line 327. Since the freezing predicate
   and the trafficability predicate share the 2 °C soil threshold, a freezing work tick is
   always a frozen-ground tick, so the wear loop never runs.

Consequence: the `coldRisk` argument to `machineBreakdownProbability` and the
`coldStartRiskPct` stamp inside the wear loop (`machinery-system.ts:550,566,572`) are dead in
the standard public surface. The only way to reach them is to construct a synthetic state with
an active order already past the scheduler gate — which is exactly what the unit test
`tests/unit/engine/w8-environmental-readiness.test.ts` ("a working machine in freezing
weather records its cold-start risk") does. It now fails for an unrelated invariant
(unknown operator `W-001`), so even that path is not currently exercised.

## What does break down in the cold

Winter breakdowns are still possible from the ordinary drivers — low condition (base
`breakdownHazard`), neglect uplift from unpaid machinery upkeep, `ppeHazardFactor`, the
header breakage curve, the tillage implement structural-break roll, night fire ignition, and
the broad `machineBreakdownProbability` camel. None of those is cold-specific.

## Fix options

- **Preferred:** treat cold as a *start* gate (documented), and delete the `coldRisk` branch
  from the per-tick breakdown probability so nobody reads it as a live 25 % hazard. Keep the
  cold-soak Night loss as the consequence of ignoring the freeze.
- **Alternative:** make the risk real by letting an order that is already active when the
  field first freezes roll `coldRisk` (breakdown) instead of a clean pause; only *starting* a
  cold machine would be refused. That would give the 0.25 a settlement path and match the
  "potential failure risk" framing.
- Whichever is chosen, add a dispatcher-level integration test (order active → freeze →
  outcome) rather than a direct `createMachinerySystem` call, so the scheduler gate cannot
  silently make the branch unreachable again.
