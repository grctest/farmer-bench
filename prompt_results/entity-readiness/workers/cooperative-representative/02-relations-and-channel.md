# Stage 2 — Best and worst relations and channel assignment

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify `communityStandingBand` maps standing to a visible band, standing changes the co-op premium/terms, and a low-standing member faces worse terms or exclusion rather than the same deal.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Standing band | `get_community` | phase `*` | `communityReport` → `communityStandingBand` (`community.ts:135-142`: ally≥85, friendly≥65, neutral≥35, strained≥15, hostile) | none | none | `state.neighbours[].standing` clamped 0..100 (`community.ts:553-576`) | `get_community.neighbours[].band`; `buildObservation().coop.band` is the buyer-standing band, not the neighbour band | none | source-verified |
| Premium gate | `deliver_to_coop` | phase `M/A/E` | `premiumEligible` from `findNeighbour(COOP_NEIGHBOUR_ID).standing` band ≥ `friendly` (`registry/community.ts:711-721`); `premiumPct = channel.price_premium_pct` (2) | premium applied in `quotedPrice` passed to `sellSpotLot` | none | standing is persisted; no per-member contract state | response includes `premiumEligible`, `premiumBand`, `coopNeighbourBand` | premium enters cash through `sellSpotLot` → `postLedgerEntry` | source-verified |
| Best relations | `deliver_to_coop` | as above | `standingDelta = deliveryWindowStandingDelta(0)` = +2 (`direct-channels.ts:205-211`) | +2 to delivery store and to `neighbour-coop` via `mirrorNeighbourStanding` | none | `marketSalePaths.counterpartyStanding['coop_contract']`, `neighbours[neighbour-coop].standing`, `reputation['neighbour:neighbour-coop']` | response echoes standing | no direct NAV effect | source-verified |
| Worst relations | missed booking Night | `applyDeliveryWindowMisses` (`market-system.ts:1049-1143`) | per-day Night sweep | docks delivery-store standing only; 8 c/bu cash loss | yes (`market-system.ts`) | `marketSalePaths.counterpartyStanding`; does NOT touch `neighbour-coop` | `DELIVERY_WINDOW_MISSED` notice | `postMarketRealizedLoss` posts `losses`/`cash` | source-verified |
| Exclusion | blacklisted buyer | `buyerStandingBlock` (`buyer-standing.ts:208-221`) | `deliver_to_coop` returns `BUYER_SUSPENDED` if `score < 15` or listed | read-only gate | - | `marketSalePaths.blacklistedBuyers` | notice via `observe-alerts.ts` | none | source-verified |

## Findings

- A low-standing member does **not** get the same deal: below the `friendly` band (65) the 2% premium drops to 0. A standing collapse well past `blacklisted` (score < 15) yields `BUYER_SUSPENDED`.
- However, the standing that gates the premium is the **neighbour community store**, which a missed delivery never reduces (COOP-H1). So the "worst relations" path (missed deliveries) does not degrade premium terms.
- `get_community` reports the neighbour band, while `buildObservation().coop.band` reports the buyer-standing band (`reputationBand` of the averaged store) — two different bands for the same relationship (COOP-H1).
- "Worse terms" is only the loss of the premium; there is no standing-scaled discount or surcharge on the co-op quote (unlike neighbour trades via `communityTermsMultiplier`).
