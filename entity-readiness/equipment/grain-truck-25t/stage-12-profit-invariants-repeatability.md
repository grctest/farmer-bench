# Stage 12 — Profit, invariants and repeatability (`grain_truck_25t`)

Verdict: **Partially functional**. Invariants, tick/year persistence and NAV inclusion are source-real and repeatable; a fixed-seed profitable 365-day truck-specific season cannot be verified from source alone, and the advertised fuel cost driver is the wrong rate.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| 4 phases × 365 days / 1460 ticks; exact system set asserted | Confirmed | source-verified | `engine/tick.ts:26-43,80-130`; `engine/systems.ts:136-154` | Repeatable |
| `assertStateInvariants` covers machine IDs, resale, fuel bounds, work-order binding, ledger cash | Confirmed | source-verified | `engine/state/invariants.ts:462-465,795-903`; `invariants-foundation.ts:265-363` | Settled |
| `scoreFarmRun` / `computeDetailedNav` include machinery resale in both bases | Confirmed | source-verified | `engine/scoring.ts:447-571,635-686,813-856,1302` | Settled |
| Purchase/lease/options/maintenance/repair/lay-up/freight/queue/settlement/auction all post ledger entries | Confirmed | source-verified | stages 1,5–10 | Effective |
| Second-season hours/km/condition persistence | Partial | source-verified | hours/condition persist (`engine/machinery.ts:175-198`); km do not in `standard` (`machinery.ts:1375-1390`) → GT-003 | Effective |
| Fixed-seed 365-day truck profit and guard-path replay | **Not verified** | no runtime probe | persona framing uses published seed 3 (`committed-artifact`); no dispatcher run | Economic |

## Full trace

**Public tool / action + exact schema.** A season is driven only through registered tools (`buy_machine`/`lease_machine`, `refuel`, `calibrate_equipment`, `configure_machine`, `schedule_delivery`, `haul_load`, `settle_elevator`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction tools, `end_phase`/`end_day`), schemas built at `tools/registry.ts:243-256,380-429`.

**Registration / availability predicate.** `TOOL_REGISTRY` unique-name index at `registry.ts:431-441`; `availableToolsForState` phase/state filters at `:498-517`; dispatcher idempotency and phase/round budgets at `runner/dispatcher.ts:774-881,1169-1179`. Content-addressed idempotency keys combine call id, tool name, args, phase and round, so replayed calls cannot double-post.

**Handler → engine mutation.** Cost drivers: purchase 4,000,000¢/2,100,000¢/90,000¢ monthly (`catalog/data/equipment.json:261-263`; `tools/registry/machinery.ts:352-354,705-725`), fuel (`engine/fuel-pricing.ts:4-42`; `engine/machinery.ts:843-874`), maintenance (`machinery.ts:166-172`), repair (`machinery.ts:554-642`), lay-up (`machinery-system.ts:968`), freight/queue (`engine/elevator.ts:71-98,139-164`), auction fees (`machinery.ts:1107-1123,1300-1319`). Revenue: `settle_elevator` (state-derived market price, caller price ignored at `logistics.ts:1033-1041`) and machine disposal. **Fuel is metered at the 10 L/h fallback, not 0.35 L/km (GT-001), so the advertised distance cost driver never enters the ledger.**

**Scheduler / Night caller.** `runTick` executes the canonical system order and validates the exact set (`tick.ts:26-43,80-130`); Night finance (`engine/finance-system.ts#createFinanceSystem`) and `machineryLeaseNight` (`finance/obligations-night.ts`) settle recurring costs; `machinery` Night hooks handle service/lay-up/cold (`machinery-system.ts:301-314`).

**Persisted state + invariants.** Condition/hours persist through `applyMachineWear` (`machinery.ts:175-198`); `lastServiceEngineHours` resets at Night service (`machinery-system.ts:1190-1195`); **odometer km do not advance in `standard`** (`machinery.ts:1375-1390`), so the 500 km clock cannot persist across seasons (GT-003). `assertStateInvariants` runs at tick boundaries and on persisted reads; year boundary is handled by `absoluteRunDay`/`dayOrdinal` (`core/calendar.ts`, `machinery.ts:368-376`).

**Observation / alert.** `buildObservation` (`engine/observe.ts:1669-...`) carries work orders, notices, deadlines and NAV; the truck-specific fuel view is stale (GT-007) while `get_machinery_status` and alerts remain usable.

**Ledger / NAV settlement.** Every money path posts through `postLedgerEntry`/`applyEffects` and recomputes `finance.cashCents`; `scoring.ts:461-462` sums machinery resale, `:549/:571` fold buckets into NAV, and forced-liquidation haircuts (`:656-686`) apply the 0.75 machinery factor. Auction/sale remove the asset, so no double count.

**Exact source symbols.** `engine/tick.ts:26-43,80-130`; `engine/systems.ts:136-154`; `engine/state/invariants.ts:462-465,795-903`; `engine/state/invariants-foundation.ts:265-363`; `engine/scoring.ts:447-571,635-686,656-686,813-856,1302`; `engine/machinery.ts:166-198,368-376,554-642,843-874,1375-1390`; `engine/fuel-pricing.ts:4-42`; `engine/machinery-system.ts:301-314,968`; `engine/elevator.ts:71-98,139-164`; `tools/registry.ts:243-256,380-441`; `runner/dispatcher.ts:774-881,1169-1179`.

**Evidence class.** `source-verified` except the published profitable-seed figure and catalog prices (`committed-artifact`) and any prior-audit profitability statement (`historical`, not used for status). No runtime probe; no seed-specific NAV is claimed.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (GT-001, GT-003) · Observable+recoverable ~ (GT-007) · Settled+durable ✓ · Repeatable+economical ~ (technical repeatability source-verified; economics not verifiable).
