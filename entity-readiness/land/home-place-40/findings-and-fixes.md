# Findings and fixes — home place 40 (`home_place_40`)

Severity-ranked. All claims are source-verified against current `src/farmbench` unless marked otherwise. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

### F-01 — Starting parcel home_place_40 has no buy/sell tenure flip [Critical]

- **Evidence:** `catalog/data/parcels.json` home_place_40 has purchase_price_cents_per_acre:null; `scenario.ts#buildStartingState` seeds it tenure:"leased" with no marketValueCents; `tools/registry/leases.ts#buy_land` returns ALREADY_HELD for any parcel already in land.parcels (l.466-472); `sell_land` returns VALIDATION_ERROR unless tenure==="owned" (l.598-604).
- **Impact:** The persona cannot buy out, sell, or book a capital gain on the one parcel it starts on; stage 2/11 core loop is blocked for this entity.
- **Exact fix:** `src/farmbench/tools/registry/leases.ts#buy_land` — add an explicit `buyout_lease` handler that, for a starting-lease parcel, prices from a catalog/engine quote, posts cash+land once, flips tenure to owned, sets marketValueCents, retires the lease agreement and removes contracted-rent liability; expose it in `tools/registry.ts#REQUIRED_TOOL_ARGS`.
- **Positive regression scenario:** Starting state + buyout_lease(home_place_40) -> exactly one owned parcel with marketValueCents, one balanced land/cash ledger entry, leased-rent liability removed, sell_land then succeeds.
- **Negative regression scenario:** buy_land(home_place_40) with no buyout tool -> UNKNOWN/ALREADY_HELD, state byte-identical, no ledger entry; repeated buyout returns ALREADY_DECIDED and posts nothing.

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

### F-11 — Starting lease rent is 12% of the catalog per-acre figure [Medium]

- **Evidence:** `scenario.ts#buildStartingState` computes annualRentCents = round(annual_rent_cents_per_acre * acres * 0.12) (l.349-351) => 108,000 cents for home_place_40, i.e. 2,700c/acre rather than the prompt-quoted 22,500c/acre. Stage 1 calls the catalog value "annual rent".
- **Impact:** Rent liability, rent due and NAV rent subtraction for the starting parcel are 12x smaller than the figure quoted in the entity prompt.
- **Exact fix:** `src/farmbench/engine/scenario.ts#buildStartingState` or `plan-prompt/land-01-home-place-40.md` — either publish and use an explicit annual rent factor with provenance, or correct the prompt to distinguish catalog per-acre list rent from contracted annual rent.
- **Positive regression scenario:** Opening lease annualRentCents equals the published contracted annual figure and installments split evenly on days 1 and 215.
- **Negative regression scenario:** An odd annual total is rejected at construction and no lease is seeded.

### F-10 — Observation does not expose parcel-level features or auction soil class [Medium]

- **Evidence:** `tools/registry/observability.ts#get_field_status` exposes field.soilClass, soil state, drainage, zones and fieldHistory but not parcel features; `tools/registry/land-auctions.ts#get_land_auctions` exposes acres/opening/reserve/rent but no soilClass or flood/program flags.
- **Impact:** Stage 1/10 claims that observations disclose flood risk, program eligibility, yard/shed/hopper and A+ soil are not met for the parcel entity.
- **Exact fix:** `src/farmbench/tools/registry/observability.ts#get_field_status` and `#get_land_auctions` — join catalog parcel features and soilClass into each row from `context.catalog.parcels`.
- **Positive regression scenario:** get_field_status on F-001 shows home_yard/shed/hopper and soil class B; get_land_auctions shows soil A for hill_quarter.
- **Negative regression scenario:** A field with no parcelId returns rows without feature keys (no crash, no fabricated labels).

### F-09 — buy_land exported schema omits handler alias and required id [Low]

- **Evidence:** `tools/registry/leases.ts#buy_land` reads `stringArgAny(input,"parcelId","parcel_id")` but `tools/input-schema-fallbacks.json#buy_land` lists only parcelId; `registry.ts#REQUIRED_TOOL_ARGS` has no buy_land entry. Validation uses a broad domain schema so the alias survives dispatch, but the provider-visible schema is narrower than the handler.
- **Impact:** A provider generating calls strictly from the exported schema cannot discover the documented snake_case alias or the required parcel argument.
- **Exact fix:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` — add `buy_land: [["parcelId","parcel_id"]]`; regenerate `src/farmbench/tools/input-schema-fallbacks.json#buy_land` to include the alias.
- **Positive regression scenario:** ExportToolSchemas for buy_land exposes the anyOf requirement and both aliases; a call with parcel_id validates and buys once.
- **Negative regression scenario:** A call with no parcel id fails schema validation with a specific issue before the handler and leaves state unchanged.

Shared advisory helpers with no live caller are findings, not passes. The prompt's two stale notes are recorded as F-06/F-12. No source, test, catalog, config or `lat.md/` file was modified.
