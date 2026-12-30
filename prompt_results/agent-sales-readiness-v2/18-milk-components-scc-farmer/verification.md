# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree, with source tracing and fixed-seed (`seed 1`) dispatcher probes (`runtime-probed`).

## Source symbol anchors (`source-verified`)

| Anchor | File present | Symbol present | Live caller(s) |
|---|---|---|---|
| `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` | yes | yes | `collectLivestock` (1749), `sellLivestockProduct` (1317), `milkGrade` (688), `dumpedMilkLossCents` (1310) |
| `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier` | yes | yes | `milkComponentPricing` (1352), `milkSccDiscountFactor` (1090), `milkOutletBlock` (847) |
| `src/farmbench/engine/dairy-operations.ts#milkGrade` | yes | yes | `milkOutletBlock` (842), `collectLivestock` (1955), `sellLivestockProduct` (1337) |
| `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare` | yes | yes | `sellLivestockProduct` (1413) only |
| `src/farmbench/engine/dairy-operations.ts#milkAndBlock` | yes | yes | `collectLivestock` (1682), `sellLivestockProduct` (1128), `livestock-cohorts.ts` (1144) |
| `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` | yes | yes | `milkSettlementMultiplier` (`dairy-operations.ts:1167`) |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | `sell_product` tool (`registry/markets.ts:1537`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | public `get_observation` tool; calls `observe-views.ts#buildSalesObservationSlices` |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | `buildObservation` sales slice (line 5606) |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | `livestock-tick.ts#advanceHerdForTick` |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | `machinery-system.ts` Night pass |
| `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` | yes | yes | `manageLivestock` action `collect` |
| `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` | yes | yes | `buy_livestock` tool (`livestock.ts:194`) |

Zero-caller anchors: **0**. Every doc-named helper resolves to a live caller. The prompt's suspected dead seam (`sccPriceAdjustmentCentsPerCwt` not reaching `milkSettlementMultiplier`; `milkSpoilageShare` only a warning) is **not** dead in this tree.

## lat.md references

- `lat.md/livestock.md` — present (Dairy and processing; Herds; detail levels)
- `lat.md/enterprise-economics.md` — present (Chains and sale paths)
- `lat.md/environmental-systems.md` — present (heat/cold chain, environmental readiness)
- `README.md` — present

## Dispatcher probes (`runtime-probed`, seed 1)

All probes use `createRun({ seed: '1' })`, `createSession`, `invokeTool`, and advance the clock via `endPhase` on a reduced standard system set (`climate`, `livestock`, `machinery`, `labor`, `markets`, `finance`). Probe conveniences: `session.roundsUsed` reset per day; `failureCounts`, `lockedCalls`, `idempotency` cleared between calls. Fixtures used to isolate a mechanic are named below.

### P1 — Full-season best-effort agent (365 days)

- Fixture: `herd.lactationDay = 100` after purchase (F-03/F-01), everything else via `invokeTool`.
- Result: 14 milk sales, 107,355 c, first sale day 44; `saleBlocked` {STANDSTILL_BLOCK 5, WITHDRAWAL_BLOCKED 25, CLINICAL_SICK 13}; `collectBlocked` {withdrawal 44, TANK_FULL 2, tank_warm 27}; `treatCount 11`; `layups 90`; herd dead head 0 by day ~110; run halted day 314 bankrupt (cash −199,700 c, NAV −178,240 c).
- Observation sample: `parlourCrew` `{scc:120, tankTempC:3, milkingsDone:1, milkingsMissed:1, mastitisCases:0, withdrawalTicks:0}`; `herdMilk` `{milk:{fatPct:3.47, proteinPct:2.98}, tankTempC:3, dumpShare:0, coolerWorking:true}`; `sales.saleableLots` had **0** milk lots.

### P2 — Calving crash (seed 1)

- Buy 6 dairy cows with `daysBred: 275`, advance days normally.
- Result: day-8 Night tick throws `TypeError: Canonical JSON does not allow values of type undefined` at `assertStandingReloadRoundTrip` ← `assertStateInvariants` (`invariants.ts:257`). Running each system separately isolates the `livestock` system introducing `livestock[1].embryoDonorGenetics` with value `undefined`.

### P3 — First-herd lactating purchase

- `buy_livestock {species:'dairy_cow', head:6, lactating:true, lactationDay:100}` → `OK`, `lactationDay: 0`, `ignoredArgs: ["lactating","lactationDay"]`.

### P4 — Winter lay-up

- Buy used `milking_parlor` day 1, advance one night → machine has `laidUp: true, layUpYearIndex 0, layUpThroughYearIndex 1`.
- `manage_livestock action=collect` → `MACHINE_OUT_OF_SERVICE {machineId:'M-1', condition:58, enablingTool:'repair_machine'}`.

### P5 — Controlled component/SCC/grade/spoilage/gate probe

- Setup: healthy lactating herd fixture (scc 100, lactationDay 100, productUnits 500, tank 3 °C, arrival standstill fixture cleared).
- Collect: `{quantity:500, valueCents:9500, scc:100, milkFatPct:3.47, milkProteinPct:2.98, componentMultiplier:0.943, sccDiscount:1.022, netPriceMultiplier:0.963, milkGrade:'standard'}`.
- Forged price: `sell_product {priceCents:4444}` → `INVALID_SALE {field:'priceCents', reason:'product price is catalog-controlled'}`.
- Control sale: `OK`, `revenueCents 9542`, `priceCentsPerUnit 19`, `milkNetPriceMultiplier 0.963`.
- Pure components: reference 1.022, low 0.865, high 1.175 (component ×0.847 / ×1.0 / ×1.15).
- Pure SCC: 50 → 1.022, 150 → 1.0, 400 → 0.959, 800 → rejected (`net 0`).
- Live SCC: scc 50 → revenue 9542; scc 400 → revenue 8841; scc 800 → collect `SCC_DUMPED`.
- Spoilage (advance 1 day without collection, tank 5 °C): `milkSpoilageShare 0.4`, `tankDumpShare 0.2`, revenue 4541 (net 4530, friction 11). Two days at 6.4 °C → share 1.0 → revenue 0 → `INVALID_SALE`.
- Wrong price observation: synthetic milk-only inventory → `basePriceCentsPerUnit 0`, `gradeDiscountRate 0.28`, `netQuoteCentsPerUnit 1`, `enablingTool 'sell_spot'`.
- Processor channel: `channel:'processor'` → revenue 9542, `receivablesDelta 9542`, cash unchanged.
- Tanks: collect at 5 °C → `COOLER_FAILURE {dumpedUnits:200}`, unitsAfter 0; collect at scc 500 → `SCC_DUMPED`, unitsAfter 0.
- Feed schema: `manage_livestock {action:'feed', inventoryLotId, quantityKg:500, allowIncompleteRation:true}` → `VALIDATION_ERROR: must NOT have additional properties`.

## Summary

- Anchors checked: 13; missing: 0; zero-caller: 0; unexported: 0.
- lat.md references unresolved: 0.
- Fixed-seed probes run: 6 (P1–P6 in `/tmp/probe18/`); every stage in section 3 has at least one source-verified live caller and, where reachable, a runtime-probed result.

