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


---

## Post-implementation verification (2026-12-30)

Re-run against the fixed tree. The original audit evidence above is retained
unchanged.

### Regression test (new)

`tests/unit/engine/agent-sales-readiness-v2-milk-scc.test.ts` — 10 tests, one
per repaired finding:

```
bun test tests/unit/engine/agent-sales-readiness-v2-milk-scc.test.ts
10 pass, 0 fail (45 expect() calls)
```

The file covers F-01 (calving survives canonical JSON), F-02 (withdrawal does
not re-seed mastitis), F-04 (winter lay-up keeps the parlor), F-05 (milk lot
quoted off component pricing), F-08 (monotone SCC ladder boundaries), F-09
(feed opt-in schema), F-10 (standstill/certificate observation), F-13 (sale
echoes the frozen component/SCC split), F-14 (`get_dairy_status` prediction)
and F-15 (fully spoiled lot disposal with a priced write-off).

### Updated stale tests

- `tests/unit/engine/enh-dairy-cull.test.ts` — first-herd lactating purchase is
  now honoured and priced (was asserted to be stripped).
- `tests/unit/engine/livestock-dairy-depth.test.ts` — SCC 150k now earns a
  small premium rather than exactly 1.0 after the monotone ladder fix.

```
bun test tests/unit/engine/enh-dairy-cull.test.ts \
  tests/unit/engine/livestock-dairy-depth.test.ts \
  tests/unit/engine/calibrated-livestock.test.ts
31 pass, 0 fail
```

### Re-run fixed-seed probes (seed 1, `/tmp/probe18/`)

| Probe | Observed after fix |
|---|---|
| `probe.ts` | `buy_livestock` lactating → `lactationDay 100`, premium 596154; SCC ladder 50k/100k +40, 150k +17, 350k/400k/500k −75, 600k −105, 750k rejected; milk saleable lot base 19, `gradeDiscountRate 0`, `netQuoteCentsPerUnit 18`, `enablingTool: sell_product`, grade `standard`, scc 100, fat 3.47, `netPriceMultiplier 0.963`; `get_dairy_status` published `milkGrade standard`, net 0.963, comp 0.943, sccDiscount 1.022; `allowIncompleteRation: true` accepted |
| `probe2.ts` | Sale echoed `milkComponentMultiplier 0.943` / `milkSccDiscount 1.022` / `milkNetPriceMultiplier 0.963`; `parlourCrew.milkSaleReadiness` published |
| `probe3.ts` | Bred herd calved without the canonical-JSON throw (head 7, lactation day reset); a Night tick with an active withdrawal leaves `mastitis 0`, `scc 80`, `missed 0` |
| `probe5.ts` | Day-330 freezing night: parlor `laidUp false`, sprayer `laidUp true`; fully spoiled lot sold → `disposed: true`, `revenueCents 0`, `milkSpoilageShare 1`, milk removed, ledger loss 9500 posted, cash unchanged |
| `probe6.ts` | 5 °C collect → `OK`, `tankDumpShare 0.2`; sale at 5 °C → revenue 7655 with `tankDumpShare 0.2` (was a whole-bucket `COOLER_FAILURE`) |
| `probe7.ts` | Lot collected day 1 sold day 3 at 5 °C → `milkSpoilageShare 0.8`, dump 0.2, revenue 1516 (lot-origin spoilage clock) |

### Other checks

- `bunx biome check <14 touched files>` → 0 errors (25 pre-existing warnings
  and 1 info, none introduced by this pass).
- `bun run types` → the default 4 GB heap OOMs on this machine (`FATAL ERROR:
  Ineffective mark-compacts near heap limit`); re-run with
  `NODE_OPTIONS="--max-old-space-size=10240"`. See the implementation report
  for the final status.
- Unrelated concurrent-tree failures observed while checking neighbours:
  `tests/unit/backlog-r5b-observe-views.test.ts` (phenology GDD target) and
  `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` (SP-4 pork curing,
  32.658 vs 33). Both are outside this report's scope and were not modified.
