# Findings and fixes — Grain truck + trailer (25 short tons) (`grain_truck_25t`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| dist-fuel | Medium | Road-haul distance burn charged once per progress tick, not per delivered load | source-verified |
| payload-weight | Low | Payload arithmetic hardcodes 56 lb/bu for every grain | source-verified |
| auction-fee | Low | 7,500¢ fee charged on failed settlement, not relisting | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 2 (3 active).

## dist-fuel — Medium

**Evidence (source-verified).** `machinery-system.ts#roadHaulBurnL:629-664` returns `haulDistanceKmForDest(dest) × rate × loads × (1+uplift)`, ignoring both `hours` and `totalDistanceKm`/`remainingDistanceKm` (which exist on the order at `scheduler/work-orders.ts:394-395,955`). `scheduler/index.ts:2093-2124` calls `workOrderFuelBurnL` on each progressed tick and posts the litres via `postWorkOrderCosts`. A multi-tick haul debits the full one-way distance repeatedly. Source-derived; runtime magnitude not probed.
**Fix (exact symbols).** Add a persistent `chargedDistanceKm` to the work order; in `machinery-system.ts#roadHaulBurnL` charge only `totalDistanceKm − remainingDistanceKm − chargedDistanceKm` and stamp it, shared by the tank draw (`machinery-system.ts:343-356`) and scheduler posting.
**Positive regression:** one 18 km load lowers a 300 L tank by exactly 6.3 L and posts one balanced pair. **Negative:** the same haul split across three ticks totals 6.3 L; a zero-progress tick burns 0 L.

## payload-weight — Low

**Evidence (source-verified).** `crop-haul.ts:82,91` uses `DEFAULT_BUSHEL_WEIGHT_LB` (56, `elevator.ts:39`) for payload bushels and load pounds; `scheduler/index.ts:455` uses the same constant for GVW. `elevator.ts:38` notes soybeans are 60 lb/bu, so a nominally legal 25-ton soybean load is ~7% overweight in pounds and can pass the axle/GVW gate.
**Fix:** thread lot `testWeight`/crop default through `crop-haul.ts#haulLoadGate`, `scheduler/index.ts#haulingComplianceVerdict` and `registry-work-order-activation.ts`, gating on the heavier figure.
**Positive regression:** a 25-ton soybean load at 60 lb/bu over the cap is rejected. **Negative:** a corn load at 56 lb/bu is accepted unchanged.

## auction-fee — Low

**Evidence (source-verified).** Prompts say `relist_machine_auction` charges 7,500¢; `machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` posts nothing and returns `relistFeeCents:0`. Current `lat.md/machinery-labor.md` documents this. Economics unchanged; no money minted.
**Fix:** prefer correcting prompt wording; if authoritative, move the fee posting into relist with a `feeAlreadyPaid` guard.
**Positive regression:** a reserve-failing auction debits exactly 7,500¢ once, relist debits 0. **Negative:** a successful auction posts no 7,500¢ charge.

## Resolved since prior audit

- **truck-tank RESOLVED:** `tools/registry/machinery.ts#catalogFuelStamp:149` stamps every catalog row with `fuel_capacity_l > 0` on buy (`:1183`) and lease (`:1813`); prior "irrigation/loader only" claim no longer reproduces.
- **config-obs RESOLVED:** status map (`machinery.ts:758-759`) publishes `configure` and `installedOptions`; prior hidden-state claim no longer reproduces at the status surface.
- **odom-drift RESOLVED:** `lat.md/machinery-labor.md` now matches `machinery-system.ts:525,1501`.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
