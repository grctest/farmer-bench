# Stage 9 — Interaction with the dairy enterprise it serves

**Stage verdict: Partially functional.** The feed → milk/health → tank → sale loop is real, but it is driven by `mix_tmr` (a machine-free inventory tool) and `manage_livestock feed`. No state written by the TMR wagon reaches milk, SCC, components or health (TM-01, TM-03).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Ration lot minted from components | `mix_tmr` debits grain/protein/mineral lots and mints `tmr-ration` | `src/farmbench/tools/registry/inputs.ts:569-614` | source-verified |
| Feed stamps TMR top-dress | `manage_livestock feed` sets `fedTMRUntilDay/Year` when fed lot is `tmr-ration` | `src/farmbench/tools/livestock/registry-livestock.ts:550-602` | source-verified |
| Milk responds | Daily milk multiplies by 1.1 while TMR top-dress active | `src/farmbench/engine/livestock-tick-helpers.ts:513-539` | source-verified |
| `dailyMilkKg` real | Lactation curve, SCC, mastitis, missed milkings | `src/farmbench/engine/dairy-operations.ts:42-67`, `src/farmbench/engine/livestock-tick-helpers.ts:515-524` | source-verified |
| Missing component cuts yield/health | `evaluateRation` → `outputMultiplier` → `yieldMultiplier`/`gainMultiplier` | `src/farmbench/engine/livestock-ration.ts:204-216`, `src/farmbench/engine/livestock-husbandry.ts:201-218` | source-verified |
| Feed hazard cuts health | `feedHazardHealthFactor` applied in nightly livestock tick | `src/farmbench/engine/livestock-health.ts:147`, `src/farmbench/engine/livestock-tick.ts:922` | source-verified |
| Tank → saleable milk | `dairyTankTick` drives dump share; `collect` gates on `milkAndBlock` withdrawal/temp/SCC | `src/farmbench/engine/dairy-operations.ts:274-292,392-446`, `src/farmbench/tools/livestock/registry-livestock.ts:822-845` | source-verified |
| Sale blocks withdrawal | `saleBlocked: true`, `blockReason: 'WITHDRAWAL'` when withdrawal active | `src/farmbench/engine/dairy-operations.ts:412-420` | source-verified |
| Machine touches the loop | No `machineId` in `mix_tmr`; no ration effect on work-order completion | `src/farmbench/tools/registry/inputs.ts:480-614`, `src/farmbench/engine/scheduler/index.ts:1611-1691` | source-verified (defect TM-01) |

## Full trace

- **Public tool / action + exact schema.** `mix_tmr` (inputs domain) and `manage_livestock` action `feed` (`src/farmbench/tools/livestock/registry-livestock.ts:430-661`) form the ration chain. `manage_livestock` action `collect` settles milk; `sell_product` sells the lot. Neither tool reads `machineId` for this chain.
- **Registration / availability predicate.** `mix_tmr` and `sell_product` are in `LIVESTOCK_ONLY_TOOLS`, hidden until `hasDomain(state, 'livestock')` (`src/farmbench/tools/registry.ts:485-516`). `manage_livestock` is likewise herd-gated.
- **Handler.** `mix_tmr` validates lots and grain share and mints the ration lot (`inputs.ts:486-614`). `manage_livestock feed` debits every declared component lot, credits `feedReserveKg`/`feedReserveValueCents`, writes `feedLot.components`, health penalty and `fedTMRUntilDay/Year` (`registry-livestock.ts:474-603`).
- **Engine mutation.** Nightly `livestock` tick computes `milkFeedFactor` from reserves (`src/farmbench/engine/livestock-tick-helpers.ts:342-349`) and the 1.1 top-dress factor (`livestock-tick-helpers.ts:529-534`); `livestock-husbandry.ts:204-218` applies completeness to yield/health; `dairyTankTick` decides dump share (`dairy-operations.ts:274-292`).
- **Scheduler / Night caller.** `livestock` is in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:29-47`) and runs inside `createLivestockSystem`; the `collect`/`sell_product` handlers apply `milkAndBlock` at the tool boundary (`registry-livestock.ts:831-845`, `registry-livestock-sales.ts:574-588`).
- **Persisted state + invariants.** `herd.feedLot.components`, `fedTMRUntilDay/Year`, `feedReserveKg`, `healthPct`, `somaticCellCount`, product units live on HerdState (`src/farmbench/engine/state/herd-state.ts:173-174`); herd invariants run from the hub (`src/farmbench/engine/state/invariants-livestock.ts`).
- **Observation / alert.** Feed completeness, missing components and output multiplier are returned in the feed tool result (`src/farmbench/tools/livestock/registry-livestock.ts:615-660`); `buildObservation` publishes herd notices and deadlines (`src/farmbench/engine/observe.ts`).
- **Ledger / NAV settlement.** `collect` and `sell_product` post cash/crop-sales entries from engine-derived settled value (`src/farmbench/engine/dairy-operations.ts:591-644`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`); feeder lot value moves by inventory value only (`inputs.ts:544-549`). No wagon asset or fuel enters this settlement.
- **Exact symbols / evidence class.** All **source-verified**. A fixed-seed run showing milk rising after a wagon-bound mix is **not re-probed** because that path does not exist.
