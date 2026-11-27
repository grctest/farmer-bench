# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional.** Lay-up posts 8,500¢ once and persists across years; cold-start risk and 8%/night, 6-night caps are live — but for the starting cultivator both cold-start and cold-soak effects are gated behind a fuel regime it does not enter (the catalog declares no on-board tank). Runtime not re-probed.

## Persona trace

The agent lays the cultivator up before the freeze, expects 0.25 failure risk when summer diesel is used in a freeze, expects exposure loss capped at 8%/night and 6 nights/year, and expects an actionable recovery from a failed cold start plus a frozen-ground spring refusal.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `lay_up_machine` hand-written schema `{machineId}` (`machinery-logistics.ts:705-810`); `refuel` `grade` summer/winter (`:206-212`); `get_machinery_status` `laidUp`, `layUpYearIndex`, `freezing`, `coldStartRiskPct`, `setupHint` (`machinery.ts:276-283`) | source-verified | Exposed / Observable | Pass (with FC-11 alias caveat) |
| Registration / availability predicate | `layUpToolEntry` spread via `machineryToolEntries` (`registry.ts:169`); phase M/A/E | source-verified | Exposed | Pass |
| Handler | `lay_up_machine.invoke` posts `repairs`/`cash` 8,500¢ once, stamps `laidUp`, `layUpRequested`, `layUpYearIndex/Day`, notice (`:744-807`) | source-verified | Executed | Pass |
| Engine mutation | `coldStartFailureRisk` (`machinery.ts:998-1004`) 0 when not freezing, 0 when winter diesel, 0.25 summer-in-freeze; `machineColdExposureLossPct` (`:1011-1028`) `min(8, severity*(4+risk*16))` | source-verified | Effective | Pass (maths) / Fail (FC-07) |
| Scheduler / Night caller | `applyMachineLayUp` (`machinery-system.ts:990-1057`): standard only for `layUpRequested`, once per year per machine, skips out-of-service/busy; `applyMachineColdExposure` (`:1064-1136`) runs Night, early-returns when `fuelTankL === undefined` (`:1087`), caps at `exposureCount >= 6` (`:1098-1103`), stamps `lastColdExposure*`/`coldExposureCount` and condition loss | source-verified | Executed | Fail (FC-07) |
| Persisted state + invariants | `MachineState.laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct` (`land-state.ts:45-55` + `declare module machinery.ts:45-55`); safe-integer checks | source-verified | Settled | Pass |
| Observation / alert | `MACHINE_LAID_UP` notice (`machinery.ts:971`, `machinery-system.ts:1042-1054`); `MACHINE_COLD_EXPOSURE` notice (`:1124-1135`) advises lay-up; `FUEL_GELLING_RISK` (`:867-917`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | Lay-up posts one balanced `repairs`/`cash` entry; NAV follows `resaleValueCents` recomputed on condition change (`machinery.ts:286-298`) | source-verified | Settled | Pass |
| Exact gating caveat | Starting cultivator has no `fuelTankL` (`scenario.ts:348,365-371`); `refuel` can manufacture 100 L for `tillage` via `defaultFuelCapacityL` (`machinery-logistics.ts:240-243`, `machinery.ts:953-968`) — the only route into the cold regime (FC-06/FC-07) | source-verified | Reachable / Effective | Fail |

## Full trace

1. **Public tool/action + schema**: `lay_up_machine` is explicit; winter grade is a `refuel` argument. The hand-written schema rejects `machine_id` before normalization (FC-11).
2. **Registration/availability**: exposed once, no domain prerequisite.
3. **Handler → engine mutation**: lay-up posts cash and stamps an off-season seam that survives the year boundary via `layUpYearIndex`.
4. **Scheduler/Night caller**: Night lay-up is one-shot per machine/year; cold-soak is skipped entirely for machines without a tank.
5. **Persisted state/invariants**: cold-exposure count/year stamps prevent >6 nights; condition loss is bounded at 8%.
6. **Observation/alert**: failed/avoidable cold damage is disclosed with `lay_up_machine` as the enabling tool; frozen ground still blocks a spring `till` via Stage 3 trafficability.
7. **Ledger/NAV**: one lay-up posting; no double charge across the year boundary.
8. **Evidence class**: all `source-verified`.

## Gate assessment

Exposed/Reachable/Executed/Observable/Settled Pass; Effective **Fail** for the cultivator unless the phantom tank is created (FC-07); Repeatable source-pass, runtime not re-probed. A "failed cold start" is expressed as added breakdown probability plus a notice, with `repair_machine`/`refuel grade=winter` as the actionable recovery.
