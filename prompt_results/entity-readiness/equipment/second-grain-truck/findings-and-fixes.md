# Findings and fixes — Second grain truck (`grain_truck_second`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| dist-fuel | Medium | Road-haul distance burn charged once per progress tick per unit | source-verified |
| payload-weight | Low | Payload arithmetic hardcodes 56 lb/bu for every grain | source-verified |
| auction-fee | Low | 7,500¢ fee charged on failed settlement, not relisting | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 2 (3 active).

## dist-fuel — Medium

**Evidence (source-verified).** `machinery-system.ts#roadHaulBurnL:629-664` computes full one-way distance × `fuel_l_per_km` × loads, ignoring `hours` and the order's persisted `remainingDistanceKm` (`work-orders.ts:394-395,955`). `scheduler/index.ts:2093-2124` posts the litres on each progressed tick. With two trucks, both orders multiply the burn; the 300 L tank and cash drain super-linearly in ticks. Source-derived; runtime magnitude not probed.
**Fix:** add persistent `chargedDistanceKm` to the work order; charge only the delta in `roadHaulBurnL` and share it with the tank draw (`machinery-system.ts:343-356`) and scheduler posting.
**Positive regression:** an 18 km load lowers a 300 L tank by exactly 6.3 L once. **Negative:** the same haul over three ticks totals 6.3 L; a zero-progress tick burns 0 L.

## payload-weight — Low

**Evidence (source-verified).** `crop-haul.ts:82,91` uses `DEFAULT_BUSHEL_WEIGHT_LB` (56, `elevator.ts:39`) for payload and GVW; soybeans are 60 lb/bu, so a nominally legal 25-ton soybean load passes overweight.
**Fix:** thread lot `testWeight`/crop default through `haulLoadGate`, `haulingComplianceVerdict` and `registry-work-order-activation.ts`.
**Positive regression:** a 60 lb/bu soybean load over cap is rejected. **Negative:** a 56 lb/bu corn load is unchanged.

## auction-fee — Low

**Evidence (source-verified).** Prompts say relist charges 7,500¢; `machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in `settle_machine_auction`'s `reserve_not_met` branch; relist posts nothing and returns `relistFeeCents:0`. Economics unchanged.
**Fix:** prefer correcting prompt wording; otherwise move the posting into relist with a `feeAlreadyPaid` guard.
**Positive regression:** failed auction debits 7,500¢ once; relist 0. **Negative:** successful auction posts no fee.

## Resolved since prior audit

- **truck-tank RESOLVED:** `machinery.ts#catalogFuelStamp:149` stamps tanks at buy (`:1183`) and lease (`:1813`).
- **config-obs RESOLVED:** status map (`machinery.ts:758-759`) publishes `configure`/`installedOptions` per unit.
- **odom-drift RESOLVED:** `lat.md/machinery-labor.md` matches `machinery-system.ts:525,1501`.
- Parallelisation is structurally supported (per-machine work orders + shared receiving capacity) but its economic benefit is not established without a fixed-seed with/without comparison; no new source defect claimed.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
