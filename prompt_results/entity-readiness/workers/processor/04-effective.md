# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

**Verdict:** Pass, with the PROC-M1 consequence carried forward. Evidence class: source-verified.

## Standing and effect (section-3 stage 3)

| Claim | Exact source symbol / arithmetic | Evidence class |
|---|---|---|
| Neutral baseline | `reputation.ts#DEFAULT_REPUTATION_SCORE = 50` (65); `#defaultCounterpartyReputation` (124–133) | source-verified |
| Bands | `reputation.ts#reputationBand` (93–100): trusted ≥85, good ≥65, neutral ≥35, watch ≥15, blacklisted <15; `REPUTATION_TRUSTED_MIN_SCORE = 85` (90) | source-verified |
| Price multiplier | `reputation.ts#reputationPriceMultiplier` (103–106) = `round((0.95 + score/1000)*1000)/1000`; neutral 50 → exactly 1.0, span 0.95–1.05 | source-verified (arithmetic) |
| Terms multiplier | `reputation.ts#reputationTermsMultiplier` (109–111) = `round((0.9 + score/500)*1000)/1000`; neutral 50 → 1.0, span 0.9–1.1 | source-verified (arithmetic) |
| Service-fee mirror | `reputation.ts#reputationServiceFeeMultiplier` (119–121) = `2 - priceMultiplier`; used for input suppliers/consultants | source-verified |
| Persisted, bounded writes | `reputation.ts#adjustReputation` (196–249) clamps via `#clampScore` (529–535); scores are integers 0..100 | source-verified |
| Processor price is applied to cash | `markets.ts:1832`: `welfareAdjustedPayoutCents = round(welfareAdjustedBaseCents * processorStanding.priceMultiplier)` → feeds `certifiedPayoutCents` (1867) and the receivable (1895) | source-verified |
| Processor terms are applied to timing | `markets.ts:1437–1440`: `processorSettlementLagDays = max(1, round(14 / processorStanding.termsMultiplier))` → default `pickupDay` (1451–1455) | source-verified |
| Blacklist gate before pricing | `markets.ts:1429–1436` calls `buyerStandingBlock`; `buyer-standing.ts#buyerStandingBlock` (222–235) returns `BUYER_SUSPENDED` before any payout | source-verified |
| Caller cannot forge a band/score | `getBuyerStanding` (`buyer-standing.ts:153–214`) derives score from `counterpartyReputationMultipliers(state, key)` + persisted delivery standing + persisted blacklist; no argument supplies any of these | source-verified |

`reputationTermsMultiplier` has four live non-definition callers: `buyer-standing.ts:206`, `credit.ts:904`, `consultation.ts:601`, `elevator.ts:1316` (plus `reputation.ts#counterpartyReputationMultipliers:188`). `reputationPriceMultiplier` is consumed by `buyer-standing.ts:119,203`, `market-sale-paths.ts:631`, and internally by `reputation.ts:187`.

## Spatial / setback interaction (section-3 stage 4)

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Welfare reputation moves processor standing and a later sale reads it | `markets.ts:1737–1739` derives `herdWelfare`; `markets.ts:1915–1919` writes `recordWelfareReputation`; `markets.ts:1922–1925` re-reads `getBuyerStanding(...).score` and publishes `processorStandingScoreBefore/After/Delta` (1985–1989) | source-verified |
| Welfare floor and price curve | `livestock-processing.ts#processorDeliveryAcceptance` (966–1019), `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD = 50` (`livestock-constants.ts:8`), `livestock-welfare.ts#welfarePremiumMultiplier` | source-verified |
| Neighbour distance/bearing/sensitive/water flags are live where documented | `community.ts#driftComplaintRisk` (981–1018) uses `neighbour.distanceKm`, `bearing` via `#NEIGHBOUR_BEARING_DEG`, `sensitiveCrop`/`waterBody`; `#nearestSensitiveNeighbour` (1148–1163); catalog flags in `neighbours.json` | source-verified |
| Applicability to processor | No distance/bearing/water-body seam is documented for a processor sale; the processor seam is welfare/quality reputation. The neighbour flags belong to the drift/donation/lease-notice seam, not this counterparty | source-verified (scope) |

## Reputation consequences — read side (section-3 stage 5)

| Key | Writer | Later reader | Evidence class |
|---|---|---|---|
| `neighbour:<id>` | `reputation.ts#recordCommunityReputation` via `community.ts:779` | `community.ts#get_reputation` neighbour branch (437–464) reads `getCounterpartyReputation` but overrides score with `neighbour.standing` and prices with `communityTermsMultiplier` | source-verified |
| `processor` (base) | `#recordWelfareReputation`, `#recordProcessorStanding` (programs.ts clawback), `animal-care.ts#rehome_livestock` | `buyer-standing.ts#getBuyerStanding` → `send_to_processing` payout/terms; `observe-views.ts:2016–2031` | source-verified |
| `regulator` | `#recordViolationReputation` (compliance.ts ×2, compliance-night.ts ×1) | `buyer-standing.ts#regulatorComplianceFactor` (118–127) → every priced buyer's price/terms via `getBuyerStanding` (202–207); `reputation.ts#regulatorStandingView` (492–515) → observation (`observe-views.ts:6055`) | source-verified |
| `landlordId` | `landlordReputationKey` + `adjustReputation` in `lease-engine.ts:1626,1945`, `finance/obligations-night.ts:442` | `scoring.ts:657` (NAV standing bucket), `community.ts:1724`, `land-auctions.ts:723`, `reputation.ts#getCounterpartyReputation` landlord branch (140–143) | source-verified |

## Shared-gate evidence matrix

| Sale outlet | Standing gate | Evidence class |
|---|---|---|
| `send_to_processing` | `buyerStandingBlock(state, processorStandingKey)` before payout (`markets.ts:1429`) | source-verified |
| `sell_spot` / `sell_direct` / elevator / logistics / forward / co-op / auction | `buyerStandingBlock` + `getBuyerStanding` at `markets-tool-sell-spot.ts:203,325`, `market-channels.ts:490,961`, `logistics.ts:1559–1560`, `marketing-contracts.ts:1118,1156`, `advanced-systems.ts:767`, `community.ts:577,677`, `observe.ts:4530` | source-verified |
| Safety/quality gates on processor-adjacent goods | `livestock-sale-gate.ts#livestockSaleGate`, `value-added-processing.ts#finishedGoodSaleGate` (shared by outlets), `food-safety.ts#lotConsumptionBlock` | source-verified |

## Complete trace

- **Public tool/action:** `send_to_processing(process)`.
- **Exact schema / registration / availability:** `01-exposed.md`.
- **Handler:** `markets.ts:1424`; price at 1832, terms at 1439, post-write read at 1922.
- **Engine mutation:** processor score persisted; payout and pickup day derived from it.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing`.
- **Persisted state / invariants:** `reputation.counterparties`, `assertReputation`.
- **Observation / alert:** `buyerTerms.processorPriceMultiplier` / `processorTermsMultiplier` (`observe-views.ts:2028–2029`).
- **Ledger/NAV:** receivable amount is the standing-priced `certifiedPayoutCents`.
- **Evidence class:** source-verified.

## Assessment

Pass. The processor standing is real, persisted, applied to price and terms, shared across sale outlets, and written back by welfare/clawback/rehome events. PROC-M1 remains the only effectiveness caveat: per-processor keys are read but not written, so two catalog processors share the base standing.
