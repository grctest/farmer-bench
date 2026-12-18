# Stage 4 — Settlement: does `maltingBarleySettlementCents` pay contract in spec and feed out of spec?

## What the docs say

- `lat.md/marketing-channels.md:15-21`: specialty settlement is gated by cleanout,
  isolation and off-type; failed lots are downgraded; signed deliveries appear in the
  deadline list.
- `lat.md/compliance-trade.md:73-77`: `maltingBarleySettlementCents` pays contract price
  only on spec, and the tool layer (not the helper) posts the cash.
- `lat.md/crops.md:209-217` (Engine-authoritative settlement): caller-supplied values never
  mint cash; `spotQuoteForLot` is the single pre-sale quote chain and `sellSpotLot`
  validates against it.

## What the code actually does

`src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents`
(lines 497-520) is a pure helper:

```
specsMet  -> round(quantity * contractPriceCents)
otherwise -> round(quantity * max(0, feedPriceCents - clamp(discountCents, 0..40)))
```

It has exactly two live callers:

1. `src/farmbench/tools/registry/markets-specialty.ts:1542-1548` inside
   `settle_specialty_contract`. The malting branch is selected only by a persisted
   contract (`contract.programmeId === 'malting_barley'`, line 1410-1411); all five
   programme documents must be filed (`MISSING_DOCUMENT`, lines 1015-1031); identity
   gates must be all met (`IDENTITY_GATES_FAILED`, lines 1159-1227); `specsMet` also
   requires `lot.grade === 'malting'`, `cumulativeQuality ≥ 0.75` and `passedSpec`
   (lines 1470-1480). Payable cash is `maltingSettlementCents`
   (`postSpecialtySettlement`, 1549-1582).
2. `src/farmbench/tools/registry/logistics.ts:1850-1864` inside `settle_elevator`. The
   branch fires for **any** barley lot graded `malting` **or** `feed` (line 1826-1828);
   `specsMet` is `report !== undefined && maltingContractClaimStatus(...).specsMet`
   (lines 1830-1849). **No contract, no documents and no identity gates are required.**

Probe results (`07-probe.md`, seed 1):

| Lot | Outlet | Posted price | Cash delta (100 bu) |
|---|---|---|---|
| grade malting, protein 11, germination 96, moisture 12 | `settle_elevator` | 600 c/bu | +60,000 c |
| grade feed, same in-band spec numbers | `settle_elevator` | 546 c/bu | +54,600 c |
| grade feed, protein 14, germination 80 | `settle_elevator` | 356 c/bu | +35,600 c |
| grade malting, spec met, signed malting contract | `settle_specialty_contract` | 600 c/bu | +60,000 c |
| grade feed, protein 14, signed malting contract | `settle_specialty_contract` | 356 c/bu | +35,600 c |

Caller price rejection (probed):

- `settle_elevator` with `priceCentsPerBu: 99999, basisCentsPerBu: 5, premiumCentsPerBu: 7`
  returned `ignoredArgs: ["priceCentsPerBu","basisCentsPerBu","premiumCentsPerBu"]` and the
  same +60,000 c cash.
- `settle_specialty_contract` echoes `priceCentsPerUnit`, `feedPriceCentsPerBu`,
  `maltingPriceCentsPerBu`, `malting`, `proteinPct`, `moisturePct`, `germinationPct` in
  `ignoredArgs` (`markets-specialty.ts:1319-1329, 1425-1428, 1511-1524`).

## What works / what is broken / fix

- Works: the helper genuinely branches on the spec; both constants reach cash; caller
  prices are rejected and echoed; inventory is consumed and the ledger posts.
- Broken:
  1. **Two settlement authorities with different gates.** The elevator pays the malting
     premium with no contract and on a feed-graded lot (probe row 2), and charges the
     malting discount to ordinary feed barley. The specialty path requires a contract,
     paperwork, identity gates and a malting grade. The same lot can price differently by
     outlet for the same spec.
  2. **The response misreports the settlement.** In the specialty path `settlementCents`
     is the generic `amount` (45,000 in the in-spec probe) while the posted `payableCents`
     was 60,000, and `maltingPriceCentsPerBu` was 546 in a case that actually paid 356
     (`markets-specialty.ts:1519-1582`).
  3. **A signed malting contract does not count as an open buyer contract.** At harvest
     `hasOpenContractForCrop` reads only `state.market.contracts`
     (`src/farmbench/engine/crop-completion.ts:490-498`), so a malting contract still
     takes the `CONTRACT_FALLBACK_FACTOR` 0.8 lot-value cut
     (`src/farmbench/engine/timing-curves.ts:1042-1064, 1093-1111`).
- Fix: extract `maltingSettlementForLot(state, lot)` and call it from both outlets; make
  the elevator path require a persisted malting programme/contract or at least
  `grade === 'malting'`; publish only numbers that match the posted cash; include signed
  specialty contracts in the harvest contract-coverage check.
