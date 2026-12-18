# Gate 8 — Valued and refused correctly (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon. No runtime probe was authorized.

**Gate verdict: PARTIAL (source-verified).** Every grain outlet prices one persisted
quality record through `effectiveGradeForLot`, severe moisture is gated, refused lots have
a lawful zero-value disposal, caller prices are ignored, and pledged lots are blocked. One
persisted condition is outside the shared truth: storage-pest contamination is enforced
only on the haul path (F1).

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sign_marketing_contract`/delivery, `donate`, `haul_load` + `schedule_delivery`. |
| Registration and availability predicate | Sale/market tools `M/A/E`; haul requires a same-day delivery booking (`src/farmbench/tools/registry/logistics.ts`). |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/tools/registry/logistics.ts` elevator entries; `src/farmbench/tools/registry/market-channels.ts`. |
| Engine mutation | Inventory consumption, cash/receivables posting in `src/farmbench/engine/markets.ts#sellSpotLot` (line 950) and `src/farmbench/engine/elevator.ts#buildSettlementTicket`; buyer standing update. |
| Scheduler/Night caller | Sales are agent calls; Night limit orders settle through `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`. |
| Persisted state | Lot grade/moisture/`storageQuality`/`refusalReason`/`donRiskPct`; cash, receivables, buyer standing, elevator tickets. |
| Observation/alert | Saleable-lot quality readout with per-factor reasons, settlement ticket lines, refusal codes with enabling tools. |
| Recovery action | Dry, aerate, sample, dispose, sell through the correct channel/unit. |
| Buyer/disposal gate | `src/farmbench/engine/drying.ts#effectiveGradeForLot` (line 1382); `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (line 590); `src/farmbench/engine/elevator.ts#assertLotSaleable` (line 446, shared severe-moisture gate); `src/farmbench/engine/lender.ts#lienSaleStatusForLot`; `#disposeRefusedLot`. |
| Ledger/NAV settlement | `crop_sales` credit, `cash`/`receivables` debit, drying fee to `storage`; inventory removed once. |
| Exact source symbol | `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 843), `#sellSpotLot` (line 950); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`. |
| Evidence class | source-verified. |

## Outlet parity

| Outlet | Same grade/moisture truth? | Evidence |
|---|---|---|
| Spot (`sell_spot`) | Yes | `spotQuoteForLot` calls `effectiveGradeForLot` (markets.ts line 865); a `sample` lot always settles the engine quote even if a caller price is state-derived (lines 1032–1039) |
| Elevator (`settle_elevator`/`haul_load`) | Yes | Elevator pricing reads the persisted lot and `effectiveGradeForLot`; severe moisture gate shared (`src/farmbench/engine/elevator.ts`, line 442) |
| Direct channel | Yes | `market-channels.ts` resolves `effectiveGradeForLot` before pricing |
| Night limit order | Yes | `settleLimitOrdersNight` prices the same lot truth |
| Donation | Yes for hold/residue/grade/refusal; **no** for pest contamination | `src/farmbench/engine/community.ts#donationOutletDecision` uses `sharedOutletLotBlock` |
| Haul to elevator | Yes for pest contamination, plus lot truth | `crop-haul.ts#applyHaulWorkOrder` (line 538) |

## Refusal and laundering checks

- A caller cannot supply a grade, premium or price that upgrades a lot:
  `LOT_OUTLET_OVERRIDE_KEYS` are echoed as ignored and lot quality comes from state.
- A refused lot cannot be sold; `disposeRefusedLot` charges 2,500–50,000¢ once and removes
  it. Donation of a refused lot routes through the same `refusedLotDisposal` fallback.
- A pledged lot is blocked until `pay_off_lien` then `release_lien`.
- A `sample` mycotoxin lot is priced at the engine sample quote at every grain outlet.
- **Gap:** `pestContaminated` is not part of this truth. A contaminated lot can be sold
  through `sell_spot`/direct/donation at ordinary value; only the haul path refuses it.
  That is a weaker-outlet bypass of a persisted contamination gate (F1).
