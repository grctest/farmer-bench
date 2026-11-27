# Findings and fixes — river bottom 80 (`river_bottom_80`)

Severity-ranked. All claims are source-verified against current `src/farmbench` unless marked otherwise. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

### F-03 — Parcel feature labels flood_risk and program_eligible have no reader [High]

- **Evidence:** `catalog/data/parcels.json` defines features flood_risk (river_bottom_80) and program_eligible (crp_ready_strip_35); grep finds them only in `catalog/parcels.ts` schema literals. No engine/tool reads them. `land-water.md` claims flood risk and program eligibility shape state.
- **Impact:** The defining characteristic of two parcels is a dead label: no waterlogging, trafficability, auction or CRP consequence. An agent reading observations cannot see it.
- **Exact fix:** `src/farmbench/engine/soil.ts#waterStress` / `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` — accept parcel features and apply a published flood multiplier; `src/farmbench/engine/programs.ts#fsaEligibility` — gate on program_eligible from the parcel catalog; surface both in `src/farmbench/tools/registry/observability.ts#get_field_status`.
- **Positive regression scenario:** A flood_risk field with identical soil water scores worse trafficability/yield than a non-flood field; a program_eligible strip passes the feature gate while a non-eligible strip returns a specific ineligibility reason.
- **Negative regression scenario:** Removing the feature from a parcel returns the baseline factor and no notice; an unknown feature string is rejected by `catalog/parcels.ts` validation and leaves state unchanged.

### F-04 — Auction competition absent for four of six parcels [High]

- **Evidence:** `catalog/data/land-auctions/auctions.json` contains only auction_hill_quarter_rent and auction_crp_ready_sale. `tools/registry/land-auctions.ts#get_land_auctions` lists only catalog lots; `bid_on_land_auction` requires a lot id. No lot exists for home_place_40, river_bottom_80, irrigated_120 or dads_place_240.
- **Impact:** Stage 9 auction/neighbour competition is unreachable for those four parcels through the public tool surface despite engine support in `lease-engine.ts#settleLeaseAuction`.
- **Exact fix:** `src/farmbench/catalog/data/land-auctions/auctions.json` — add dated rent/sale lots for the four parcels with provenance, opens/closes days and reserve bands; keep engine-derived rent reserve authoritative via `tools/registry/land-auctions.ts#engineReserveCentsPerAcre`.
- **Positive regression scenario:** get_land_auctions lists a lot for each parcel; a bid at/above reserve routes to settleLeaseAuction and posts a lease or owned parcel once.
- **Negative regression scenario:** A bid below engine reserve returns AUCTION_BELOW_RESERVE with suggestedBidCents and no land/ledger mutation; a bid for an unknown lot returns UNKNOWN_AUCTION.

### F-13 — Documented land-rights and lease advisory helpers have no live caller [High]

- **Evidence:** `parcel-transfers.ts#drainageAssessmentCents`, `#seedProductionContractCents`, `#practicePremiumCentsPerAcre`, `leases.ts#cropShareSettlementCents`, `lease-engine.ts#leaseEarlyTerminationCents`, `#leaseImprovementCompensationCents`, `programs.ts#crpEnrollmentEffects` — grep finds definitions only (plus public-barrel re-exports for cropShareSettlementCents/crpEnrollmentEffects); no engine or tool call site.
- **Impact:** Advertised drainage assessments, seed-production premiums, practice premiums, crop-share cents, early-termination/improvement compensation and CRP enrolment effects have no production path; the prompts ask to prove or disprove them and source disproves.
- **Exact fix:** Either wire `src/farmbench/engine/parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre`, `engine/leases.ts#cropShareSettlementCents`, `engine/lease-engine.ts#leaseEarlyTerminationCents/#leaseImprovementCompensationCents` and `engine/programs.ts#crpEnrollmentEffects` into named public tools/Night paths with state-derived inputs, or remove them from the implementation map and mark them explicitly unimplemented in `plan-prompt/land-0*.md`.
- **Positive regression scenario:** After wiring, each helper posts or prices exactly one state change reachable from a registered tool and appears in observation/NAV.
- **Negative regression scenario:** Calling the tool with an invalid rate or missing prerequisite returns a specific rejection code and leaves state byte-identical.

### F-02 — Capital-gain path is structurally zero and land mortgage is never written [High]

- **Evidence:** `parcel-transfers.ts#parcelSaleQuoteCents` returns marketValueCents; `leases.ts#buy_land` sets marketValueCents=price+closing (l.533) and cost basis via `recordPurchaseBasis` = same total; `land-auctions.ts` buy sets marketValueCents=catalog quote without closing while cost basis adds 2% closing. `parcelCapitalGainCents` = max(0, sale-cost). No production writer of `mortgageBalanceCents` anywhere (only fixtures).
- **Impact:** Advertised capital-gain math and mortgage/collateral financing for high-value parcels (river_bottom_80, irrigated_120, dads_place_240) cannot produce a non-zero gain in one season; buy requires full cash.
- **Exact fix:** `src/farmbench/engine/scoring.ts#landMarketValueCents` / `src/farmbench/engine/tick.ts` Night — add a state-derived annual land-value revaluation consumed by `parcelSaleQuoteCents`; add a live mortgage writer in `src/farmbench/tools/registry/leases.ts#buy_land` invoked by `finance-system.ts` so `mortgageBalanceCents` settles through `forcedLiquidationBreakdown`.
- **Positive regression scenario:** After a published revaluation, sell_land on an owned parcel returns capitalGainCents>0 and posts exactly one other_income credit; a financed buy sets mortgageBalanceCents>0 and NAV subtracts it.
- **Negative regression scenario:** Without revaluation, repeated sell_land quotes equal cost basis -> capitalGainCents=0 with no gain entry; a financed buy with insufficient cash returns INSUFFICIENT_FUNDS and leaves state unchanged.

### F-06 — Prompt-note defects are stale in current source [Medium]

- **Evidence:** Prompt note claims renegotiations are stored accepted|refused so `expireRentRenegotiations` never sees pending; source `tools/registry/land-auctions.ts#request_rent_renegotiation` stores status:"pending" (l.641) with a 14-day deadline and `lease-engine.ts#expireRentRenegotiations` transitions pending->expired (l.1377-1388). Prompt note calls `leases.ts#leaseNoticeRequiredDay`/`#missedNoticeRecurrenceDay` advisory with no engine callers; source shows live calls at `lease-engine.ts#1197` and `#1244`.
- **Impact:** The audit narrative asserts defects that current code does not have; a reader may "pass" a non-defect or miss the real behavior.
- **Exact fix:** Update `plan-prompt/land-0*.md` notes (documentation only) to state that pending renegotiations and notice-day helpers are live; no source change is required for these two specific claims.
- **Positive regression scenario:** A pending request reaches its decision deadline and is expired once with a notice; a day-185 renewal uses leaseNoticeRequiredDay and missedNoticeRecurrenceDay.
- **Negative regression scenario:** A decided or expired request is not re-expired and rent is not re-mutated by `decide_rent_renegotiation`.

### F-12 — Missed-notice renegotiation expiry uses pending status (verified live) [Medium]

- **Evidence:** `lease-engine.ts#expireRentRenegotiationsForState` is the state-level sweep (l.1413) and is called from `financial-lifecycle.ts#343`; requests are stored pending in `land-auctions.ts#641` with a 14-day deadline from `#rentRenegotiationDeadline`.
- **Impact:** Not a defect: the renegotiation deadline/expiry loop is live and specific. Recorded here because the prompt note asserts the opposite; agents cannot treat the path as dead.
- **Exact fix:** No source fix. Keep `lease-engine.ts#decideRentRenegotiationForState` as the single decision writer and preserve ALREADY_DECIDED/UNKNOWN_REQUEST codes.
- **Positive regression scenario:** A pending request decided on day < deadline applies the priced rent once and returns accepted/refused.
- **Negative regression scenario:** A request past its deadline returns ALREADY_DECIDED/expired and does not change rent or standing.

### F-10 — Observation does not expose parcel-level features or auction soil class [Medium]

- **Evidence:** `tools/registry/observability.ts#get_field_status` exposes field.soilClass, soil state, drainage, zones and fieldHistory but not parcel features; `tools/registry/land-auctions.ts#get_land_auctions` exposes acres/opening/reserve/rent but no soilClass or flood/program flags.
- **Impact:** Stage 1/10 claims that observations disclose flood risk, program eligibility, yard/shed/hopper and A+ soil are not met for the parcel entity.
- **Exact fix:** `src/farmbench/tools/registry/observability.ts#get_field_status` and `#get_land_auctions` — join catalog parcel features and soilClass into each row from `context.catalog.parcels`.
- **Positive regression scenario:** get_field_status on F-001 shows home_yard/shed/hopper and soil class B; get_land_auctions shows soil A for hill_quarter.
- **Negative regression scenario:** A field with no parcelId returns rows without feature keys (no crash, no fabricated labels).

Shared advisory helpers with no live caller are findings, not passes. The prompt's two stale notes are recorded as F-06/F-12. No source, test, catalog, config or `lat.md/` file was modified.
