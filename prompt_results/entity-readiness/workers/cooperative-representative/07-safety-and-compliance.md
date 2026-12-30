# Stage 7 — Safety and compliance analogue (delivery gates)

**Verdict:** Functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify contracted co-op deliveries respect grade, moisture and residue gates like any other outlet; a quality failure produces a real dock/refusal rather than a log line; delivery obligations/traceability holds persist and are observable; a rejected lot does not become cash.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Grade truth | `deliver_to_coop` | phase `M/A/E` | `spotQuoteForLot(state, lot.id, COOP_DELIVERY_BUYER_ID)` (`markets.ts:860-950`) applies persisted grade/quality factors | price used in `sellSpotLot(..., priceIsStateDerived=true)` | - | persisted lot grade/quality | response reports grade-adjusted price | cash | source-verified |
| Moisture | `deliver_to_coop` | as above | severe moisture gate (`handlingProfile.elevator_severe_moisture_pct`) → `ELEVATOR_REJECTED`; `elevatorScaleShrink` / `elevatorDryingFeeCents` (`registry/community.ts:622-660, 733-758`) | shrink reduces conforming bushels; drying fee posts | - | - | `ELEVATOR_REJECTED` / ticket lines | `sellSpotLot` revenue = gross − drying fee | source-verified |
| Residue / hold / soundness | `deliver_to_coop` | as above | `neighbourSaleBlock` → `sharedOutletLotBlock(lot, clock, 'neighbour_sale')` (`community.ts:375-440`); `HONEY_WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, PHI, hold, mold etc. | refuses | - | lot flags | refusal code + `enablingTool` | none | source-verified |
| Lien / graded hold | `deliver_to_coop` | as above | `lotSettlementGuard({ state, lots:[lot], foodSafety:false })` (`registry/community.ts:604-618`) | refuses before inventory move | - | `marketSalePaths.counterpartyStanding`/liens | `SALE_REQUIRES_LIEN_RELEASE` | none | source-verified |
| Traceability | `deliver_to_coop` | as above | chain-audit traceability gate via `neighbourSaleBlock` | refuses | - | chain audit state | `TRACEABILITY_INCOMPLETE` | none | source-verified |
| Non-conforming not cashed | `deliver_to_coop` | as above | all gates precede `sellSpotLot` | no mutation on reject | - | inventory unchanged | - | no cash | source-verified |

## Findings

- The co-op outlet runs the same state-derived grade, moisture, residue/hold, traceability and lien gates as other sale outlets; failures return specific codes and do not post cash.
- A quality failure (e.g. moisture above the severe gate) refuses; a conforming wet load is docked through shrinking/drying on the settlement ticket and paid accordingly.
- Minor: the delivery ignores the channel's `delivery_slots` (morning) and the crop-id list (COOP-M5, COOP-H5).
