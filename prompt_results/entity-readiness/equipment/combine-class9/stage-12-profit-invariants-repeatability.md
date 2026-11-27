# Stage 12 — Profit, invariants and repeatability

Verdict: **Partially functional**. Technical persistence, single-writer settlement, invariants and scoring are source-wired; the advertised loss/calibration economics are not (Stage 4), and entity-specific 365-day profitability cannot be claimed from source alone.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| Single fixed-seed 365-day year reconciles purchase/lease → fuel → losses → maintenance/repair/lay-up → sale/auction → graded bushels → NAV | Chain is source-wired; **no combined run executed** | source-verified for each leg; economic result `not verifiable` | Stages 1–11 traces | Repeatable / economic |
| Second season persists hours, condition, 365-day calibration clock | Confirmed for state fields; not measured over a run | source-verified | `engine/machinery.ts:156-163`; `engine/calibration.ts:61`; `engine/machinery-system.ts:1086-1136` | Settled+durable |
| Guard paths fail safely | Confirmed for modeled guards (Stage 11) | source-verified | `runner/dispatcher.ts:798-867` | Repeatable |
| `assertStateInvariants` includes the asset | Confirmed | source-verified | `engine/state/invariants.ts:89,795-796,896-903`; `invariants-foundation.ts:264-346`; `invariants-extra.ts:645-663` | Settled |
| `scoreFarmRun` includes asset and losses | Confirmed (resale bucket); rotor/cracked loss reach value via the *other* model | source-verified | `engine/scoring.ts:461-462,549,571,658,686`; `engine/crop-completion.ts:995-999,1148` | Settled |
| 35-day lead and 45 L/h burn materially affect viability | Source-real; magnitude not measured for this entity | source-verified | `catalog/data/equipment.json:231,244`; `engine/machinery.ts:971-995` | Economic |

## Full trace

**Public tool / action + exact schema.** Full season is only reachable through the dispatcher tool surface traced in Stages 1–11 (`buy_machine`/`lease_machine` → `configure_machine`/`calibrate_equipment`/`refuel` → work orders with `harvest` + settings/header → `store_grain`/sale tools → `repair_machine`/`schedule_maintenance`/`lay_up_machine` → `sell_machine`/auction tools). No direct engine mutation is exposed to providers (`tools` are the sole mutation path per `lat.md/tools.md`).

**Registration / availability predicate.** `TOOL_REGISTRY` uniqueness and provider visibility (`tools/registry.ts:380-441,520-522`); phase gating via `availableToolsForState` (`:498-517`). No combine-specific tool is hidden after acquisition.

**Handler → engine mutation.** Each leg posts through `applyEffects` (`engine/effects.ts:104`) and `postLedgerEntry` (`engine/ledger.ts:132`), recomputing `finance.cashCents`; asset state is mutated only inside handlers. Loss legs: rotor/cracked from `combineLossFromSettings` at lot creation (`crop-completion.ts:995-999`); rock damage ledger (`:1336-1347`); maintenance (`:1151-1232` of machinery-system); repair (`machinery-repair.ts:236-262`); lay-up (`machinery-logistics.ts:751-767`); fuel (`machinery-logistics.ts:274-290,563-575`).

**Scheduler / Night caller.** `runTick` (`engine/tick.ts:80`) advances 1460 ticks/year (committed-artifact: `lat.md/agent-readiness.md:113`); `createMachinerySystem` runs wear/breakdown each tick and maintenance/lay-up/cold exposure at Night (`machinery-system.ts:159-309`); `machineryLeaseNight` settles scheduled lease payments (`engine/finance/obligations-night.ts:334-...`).

**Persisted state + invariants.** Hours (`engineHours`, `lastServiceEngineHours`), condition/resale, `calibrationDays.combine`, `coldExposureCount` are persisted machine fields; `assertStateInvariants` (`:89`) validates machine IDs, value bounds and work-order binding on persisted reads. Year-boundary persistence is by `yearIndex` fields (`layUpYearIndex`, `lastColdExposureYearIndex`, `calibrationDays` ordinals), so a second year resets exposure counts but not hours/condition.

**Observation / alert.** `get_machinery_status`, `get_observation` (`engine/observe.ts:1669`) and notices expose readiness; the agent has the disclosures necessary to plan the second cycle.

**Ledger / NAV settlement.** `scoreFarmRun` (`engine/scoring.ts:813`) includes `machinery` as `sum(machine.resaleValueCents)` (`:461-462`), with weight buckets at `:658,686`; cash flows are single-posted. Published reference (`README.md:3-5`) shows seed 3 profitable for the *scripted* driver overall — `historical`/`committed-artifact`, not evidence for this entity.

**Exact source symbols.** `engine/tick.ts:80`; `engine/effects.ts:104`; `engine/ledger.ts:132`; `engine/scoring.ts:461-462,549,571,658,686,813`; `engine/state/invariants.ts:89,795-796,896-903`; `engine/state/invariants-foundation.ts:264-346`; `engine/crop-completion.ts:995-999,1148,1152-1166`; `engine/finance/obligations-night.ts:334-...`.

**Evidence class.** Leg-by-leg `source-verified`; published reference figures `historical`/`committed-artifact`. **No `runtime-probed` result and no entity-specific economic verdict.**

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✗ for calibration/settings economics (CC9-001) · Observable+recoverable ✓ for modeled guards · Settled+durable ✓ · Repeatable+economical — technical repeatability source-supported; **economic viability not verifiable** without an authorized fixed-seed dispatcher probe and an entity-specific NAV reconciliation.
