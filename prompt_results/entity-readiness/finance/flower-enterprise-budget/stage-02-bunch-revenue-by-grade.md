# Stage 02 — Bunch revenue by grade

**Verdict: Functional for grading and unit gates; no enterprise-specific margin read.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket` compute grade revenue | `market-sale-paths.ts#settledLotPriceCents:205-290`, `#GRADE_DISCOUNTS:128-129`, `engine/elevator.ts#buildSettlementTicket` | Payable price = min(booked value, graded market quote); caller price cannot exceed quote | S |
| Grade order a > b > c > cull | `engine/flower-contract.ts#FLOWER_GRADES:33-38`; `engine/grade-discounts.ts#GRADE_DISCOUNTS` floral rows 0/0.08/0.22/0.65 (CA `flowers.md#Quality`) | Strictly increasing discount → decreasing payable | S/CA |
| Every florist outlet pays source truth | `tools/registry/market-channels.ts:463-532` unit/grade gates, liens at `593`, capacity at `712`; `market-system.ts:1104,1464` rejects bunch lots on bushel paths | `florist_direct` accepts florist_a/b/c bunches; `flower_cull` cull-only; oil_crush sunflower lb only | S |
| No caller price / oilseed bushel leak | `market-sale-paths.ts#bushelOnlyLotBlock:43-64`, `#assertBushelOnlyLot:79-89`; `markets.ts#IGNORED_SALE_PRICE_ARGS:118-130` | Flower lots refused by bushel outlets; price keys echoed as ignored | S |

## Complete trace

- **Tools / actions**: `sell_spot`, `sell_direct`, `sell_product`, contract settlement — all route through `market-sale-paths.ts` graded price and the shared unit gate.
- **Handler / engine mutation**: ledger posting from `settledLotPriceCents`; no caller-set gross.
- **Night caller**: `market-system.ts#createMarketSystem` marks and rejects non-bushel lots.
- **Persisted state / invariants**: lot `grade`, `storageQuality.handlingClass`, inventory quantity in bunches.
- **Observation / alert**: `get_residue_status`/channel readouts; grade visible on held lots (`storage.ts:1126`).
- **Ledger / NAV**: `buildSettlementTicket` reconciles one ticket per sale.
- **Finding**: revenue is real but no per-cut flower revenue total is surfaced (FBE-02).
- **Evidence class**: S/CA; no runtime probe.
