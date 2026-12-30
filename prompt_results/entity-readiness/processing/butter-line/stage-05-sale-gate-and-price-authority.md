# Stage 5 — Sale gate and price authority

## Question

Are `finishedGoodPriceCentsPerKg` (9,500¢/kg) and `finishedGoodSaleGate` the only
authority, do `sell_direct` and `sell_product` accept `processed_*` lots while
ignoring caller prices, and does every outlet enforce the same gate?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Price register | `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:211`) | source-verified | `processed_butter` → 9,500; unknown `processed_*` suffix → `undefined` |
| Sale gate | `finishedGoodSaleGate` (`:667`) | source-verified | `EXPIRED_PRODUCT` (spoiled or past `produced + effectiveShelfLifeDays`), `TRACEABILITY_INCOMPLETE` (no `sourceLotId` or incomplete lineage), `WITHDRAWAL_ACTIVE` (inherited or current) |
| Gate is state-only | `finishedGoodSaleGate` signature takes `state, lot, clock` | source-verified | no caller argument can clear a hold |
| `sell_direct` accepts | `market-channels.ts:499`, finished branch at `:548` and `:916` | source-verified | also bypasses the channel `crop_ids` check for a direct channel when `finishedPrice !== undefined` |
| `sell_direct` gate | `finishedGoodSaleGate` at `:916` | source-verified | returns the block code with `settlementCents: 0`; nothing is sold |
| `sell_direct` pricing | `channelPrice = directSalePriceCents(9500, premium, standing)` + `settledLotPriceCents` (`market-sale-paths.ts:645`) | source-verified | engine-owned base + engine-owned channel premium + delivery penalty; caller price keys only echoed in `ignoredArgs` |
| `sell_direct` grade parity | `finishedFlowerGrade` only for flower goods; non-flower finished goods pass no `grade` to `settledLotPriceCents` | source-verified | a finished butter lot prices at the register/channel quote (resolved grade defaults to `US No. 1` = ×1) |
| `sell_direct` labour | `directLabourCostCents` (`direct-channels.ts:129`, 1,800¢/h) | source-verified | direct_csa charges 1.5 min/kg = 45¢/kg |
| `sell_product` accepts | `markets.ts:1372`; `finishedGoodPriceCentsPerKg(product) !== undefined` at `:1387` | source-verified | routes to `sellFinishedGoodLot` |
| `sell_product` price | `sellFinishedGoodLot` (`markets.ts:176-330`) | source-verified | flat `finishedGoodPriceCentsPerKg`; a caller `price*` key is echoed in `ignoredArgs` |
| `sell_product` gate | `finishedGoodSaleGate` at `markets.ts:255` | source-verified | refuses `EXPIRED_PRODUCT` / `WITHDRAWAL_ACTIVE` before `sellSpotLot` |
| `sell_product` lien | `lienSaleGuard(state.programsState.applications, lot.id)` | source-verified | `SALE_REQUIRES_LIEN_RELEASE` on the resolved lot id |
| `sell_product` availability | `availableToolsForState` `LIVESTOCK_ONLY_TOOLS` exception (`registry.ts:1092-1122`) | source-verified | exposed when processed inventory or value-added lines/batches exist, even with no livestock |
| Specialty contract outlet | `markets-specialty.ts:1007` | source-verified | `finishedGoodSaleGate` applied before settlement |
| Community donor/trade outlet | `engine/community.ts:432` | source-verified | `finishedGoodSaleGate` applied before any transfer |
| Night contract/delivery settlement | `engine/market-system.ts:1793` | source-verified | `finishedGoodSaleGate` blocks committed delivery of a spoiled lot |
| `sell_spot` | `markets-tool-sell-spot.ts:266-277` | source-verified | no market quote for `processed_butter` → `INVALID_SALE` ("no current spot quote is available"); cannot be used to bypass the gate |
| Anti-mint clamp | `sellSpotLot(..., priceIsStateDerived = true, authoritativePriceCentsPerUnit = price)` | source-verified | caller marks never enter either outlet |
| Observation price | `get_value_added_status.finishedLots[].salePriceCentsPerKg` | source-verified | calls the same `finishedGoodPriceCentsPerKg` |

## Trace

- **`sell_direct`**: reads `channel` + `crop='processed_butter'`; resolves a
  `processed_butter` lot; `finishedPrice = 9,500`; computes `channelPrice` from the
  register and the channel's engine-owned premium; runs `finishedGoodSaleGate`;
  `settledLotPriceCents` resolves the payable; `sellSpotLot` posts cash/crop-sales and
  removes the lot's quantity; direct channel labour and standing update follow.
- **`sell_product`**: same register and gate; `sellFinishedGoodLot` picks a saleable
  lot (there is no `lotId` selector — CL-06), refuses the gate, then calls
  `sellSpotLot` with the register price as the authoritative reference.
- **Caller price**: both outlets echo any `price`/`priceCents`/`priceCentsPerKg`/
  `pricePerKg`/`unitPriceCents` in `ignoredArgs`; nothing reads them.
- **Settlement / ledger**: revenue = `quantity × engine price`; the finished lot is
  reduced or removed; `cash` debited and `crop_sales` credited inside `sellSpotLot`.
- **Recovery**: a refusal through the gate leaves state untouched and returns the
  block code (`EXPIRED_PRODUCT` / `WITHDRAWAL_ACTIVE` /
  `TRACEABILITY_INCOMPLETE`).

## Status

- **Outcome: functional with caveats (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- **Finding M-02**: expiry recovery hints disagree. `sell_direct` maps
  `EXPIRED_PRODUCT` to `get_food_safety_status` (`market-channels.ts:922-925`),
  the specialty contract and Night settlement map it to `process_value_added_batch`
  (`markets-specialty.ts:1016`, `market-system.ts:1791`), and `sell_product` returns
  no `enablingTool` at all (`markets.ts:256`). The only working recovery is
  `dispose_expired_finished_good`.
- **Finding M-04 (CL-06)**: `sell_product` has no lot selector; `sellFinishedGoodLot`
  ignores a caller `lotId` and picks any saleable lot, then the first lot.
- **Finding L-05**: `sell_product` maps `TRACEABILITY_INCOMPLETE` to
  `RESIDUE_REJECTED` (`markets.ts:258-262`).
- The sale price is **not** literally 9,500 in every channel: an engine-owned direct
  channel premium and standing multiplier scale it (e.g. direct_csa 22% at standing
  50 → 10,545¢/kg, less 45¢/kg channel labour). This is still engine-controlled and
  caller-proof; it does not fix the negative margin (H-01).
