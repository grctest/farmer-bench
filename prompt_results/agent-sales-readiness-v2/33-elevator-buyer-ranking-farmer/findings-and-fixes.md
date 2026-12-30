# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md`.
Method: fixed-seed (`seed: '1'`) dispatcher probes (`run/probe-*.out.json`) plus source caller-chain verification.

## Severity-ranked findings

### F1 — HIGH — Buyer premium/basis is clipped to the lot's pre-sale book value at settlement

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 882) — `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` — reached from `src/farmbench/tools/registry/logistics.ts#settle_elevator` (the `settledPricing` call passes `lot.valueCents`).
- **Caller chain:** `get_elevator_matrix` → `rankHaulDestinations` → `elevatorBuyerAlternatives` ranks `direct_csa` at 278,280c (premium 101c/bu); `haul_load` stamps `buyerId: direct_csa`; `settle_elevator` reads `destinationRealizedPriceCents` (realized 531c/bu) but then `settledLotPriceCents` caps payable at the harvest book value 500c/bu.
- **Probe:** `run/probe-settle.out.json` — ranked 278,280 / ranked-at-settle 262,749; paid `settlementCents: 249,500`, `priceCentsPerUnit: 500`, while `realizedPriceCentsPerBu: 531`. Low-book lot (`valueCents: 100000` → 200c/bu): paid `99,800` / 200c/bu while `realizedPriceCentsPerBu: 531`.
- **Impact:** the top-ranked buyer's premium never reaches cash or NAV; the ranking's upside is cosmetic. NAV delta is 0.
- **Fix:** in `settle_elevator`, pass `bookValueIsCostBasisOnly: true` into `settledLotPriceCents` (or omit `valueCents` when a ranked destination quote is applied) so `gradeAdjustedMarketPriceCents` (including basis + premium) is the payable. Add a regression test: a lot whose `valueCents` is below the ranked realized quote must settle at the realized quote, and `settlementCents` must reconcile to `rankedNetRevenueCents` less freight/queue already charged.

### F2 — HIGH — Competitor occupancy is static; `createCompetitorSystem` never changes the queue or price

- **Where:** `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` (line 331) → `advanceCompetitorArenaOneDay` only updates `navCents`/`cashCents`; `competitorQueueBuForAbsoluteDay` (line 242) ignores `absoluteDay`; `competitorElevatorQueueUnits` (line 215) is a pure function of catalog `contractor_capacity_pct`, capped at 4,000 bu.
- **Probe:** `run/probe-competitor.out.json` — baseline, one-day forward, all rivals at 100%, and all rivals idle produce identical `premiumCentsPerBu`/`basisCentsPerBu`/`netRevenueCents` for every buyer; only `remainingCapacityBu` for `spot_elevator` changes (1,000 ↔ 5,000). No public tool can change `contractorCapacityPct`.
- **Impact:** "a rival fills capacity" is unreachable end-to-end; the documented supply/competitor pressure never touches buyer quotes.
- **Fix:** in `advanceCompetitorArenaOneDay`, derive a bounded daily `bookedUnits`/`contractorCapacityPct` from the seeded rival action; make `competitorQueueBuForAbsoluteDay` read the persisted `elevatorSlots` row for that absolute day instead of `void absoluteDay`. Or, if static occupancy is intentional, remove the dynamic-occupancy claim from `lat.md/events-markets.md` and the prompt docs and delete the dead `absoluteDay` parameter.

### F3 — HIGH — Ranked queue/net revenue differs from the queue actually charged at haul and settlement

- **Where:** `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (line 519, distance-discounted `occupancyShare`, unscoped `competitorQueueBuForDay`) vs `unifiedReceivingQueue` (line 598/610, flat, unscoped NPC queue); `remainingReceivingBu` (line 160) scopes the NPC queue by `dest`.
- **Probe:** `run/probe-queue.out.json` — 5,000 bu booked to `coop_contract`: ranked `queueWaitHours: 6.486`, `queueIdleCostCents: 29,187`, `netRevenueCents: 204,536`; `haul_load` actual `queueWaitHours: 7`, `queueIdleCents: 31,500`, `queuedBu: 8500` (2,313c mismatch). With rivals idle the same buyer ranks `queueWaitHours: 0`, `netRevenueCents: 233,723`.
- **Impact:** the journey advertised by the ranking is not the journey the settlement charges; the ranked net is not authoritative.
- **Fix:** in `rankHaulDestinations` pass `channel.id` to `competitorQueueBuForDay` (so non-elevator buyers never inherit the shared elevator queue) and compute the queue via the same `unifiedElevatorQueueBu`/`elevatorQueueCost` helper `haul_load`/`settle_elevator` use, eliminating the distance-discounted `occupancyShare`. Add an invariant that ranked net equals settled net.

### F4 — MEDIUM — `sell_spot` silently ignores caller `basisCentsPerBu` and `priceCentsPerBu`

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#attemptedSpotPriceArgs` (line 98) filters `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (line 221), which lacks `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` (and snake_case).
- **Probe:** `run/probe-basis.out.json` — `priceCents: 99999` → `INVALID_SALE / CALLER_PRICING_IGNORED`; `priceCentsPerBu: 99999` → `OK` at 460c; `basisCentsPerBu: 999` → `OK` at 460c with no `ignoredArgs`.
- **Impact:** an agent gets no clear rejection for the natural bushel-named pricing keys, weakening the "caller quote is rejected" guarantee.
- **Fix:** add `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`, `price_cents_per_bu`, `basis_cents_per_bu`, `premium_cents_per_bu` to `IGNORED_SALE_PRICE_ARGS`, and add them to `run/probe-basis` expectations.

### F5 — MEDIUM — No catalog-backed engine basis; buyer basis starts at 0 everywhere

- **Where:** `src/farmbench/tools/registry/logistics.ts#deriveBuyerTerms` (line 405) derives `basisCentsPerBu` only from `state.extendedSystems.marketSalePaths.counterpartyStanding[channel.id]` × 2c/pt; there is no basis field in `markets.json` or `receiving.json`.
- **Probe:** all matrix probes show `basisCentsPerBu: 0` for every buyer (e.g. `run/probe-matrix.out.json`, `run/probe-competitor.out.json`).
- **Impact:** the documented "engine basis" input to the ranking is effectively absent at opening, so buyer choice is driven by catalog premium, freight and queue only.
- **Fix:** add a `basis_cents_per_bu` term per elevator buyer (catalog channel/receiving row or a market-system regional basis) and fold it into `deriveBuyerTerms`; or document that basis is standing-only.

### F6 — MEDIUM — `selectElevatorBuyer` is a doc-named helper with no live caller

- **Where:** `src/farmbench/engine/elevator.ts#selectElevatorBuyer` (line 658); `lat.md/marketing-channels.md` describes it as the chooser. `rg selectElevatorBuyer src/` returns only `public/` barrels and unit tests; `rankHaulDestinations` calls `elevatorBuyerAlternatives` directly.
- **Impact:** dead production seam; documentation overstates the live path.
- **Fix:** call `selectElevatorBuyer` from `rankHaulDestinations` (or explicitly note it is a tested-only convenience) and update the doc reference.

### F7 — MEDIUM — Direct premium buyer is excluded for lots over 600 bu by a per-sale cap

- **Where:** `src/farmbench/tools/registry/logistics.ts#premiumChannelEligible` (line 439) treats `channel.daily_capacity_units` (`direct_csa: 600`) as a per-sale gate; `receiving.json` grants `direct_csa` 2,000 bu/day capacity.
- **Probe:** `run/probe-matrix.out.json` (1,000 bu) ranks only `coop_contract` (9c) and `spot_elevator` (0c); `run/probe-competitor.out.json` (500 bu) restores `direct_csa` (101c) as the top buyer.
- **Impact:** the highest-premium buyer is silently unavailable for normal truckload sizes, understating achievable net revenue.
- **Fix:** apply `daily_capacity_units` as a day aggregate (mirroring the direct-channel counter) and use the receiver's `capacity_bu_per_day` for single-load eligibility; at minimum return an exclusion reason in the matrix.

### F8 — LOW — Default observation omits per-buyer terms; ranking requires a separate read

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574) returns only `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator`.
- **Probe:** `run/probe-matrix.out.json` — `hasBuyerTerms: false`; `observation.sales.elevator` exposes shared slots/freight rate but no per-buyer basis/premium/net.
- **Fix:** add a compact `buyerRanking` slice pointing to `get_elevator_matrix` word/action, as recommended in `01-orientation.md`.

### F9 — LOW — `get_elevator_matrix` rejects a caller basis with a generic schema error

- **Where:** the hand-written schema at `src/farmbench/tools/registry/logistics.ts:849` (`additionalProperties: false`) returns `VALIDATION_ERROR` for `basisCentsPerBu`.
- **Probe:** `run/probe-basis.out.json` — `{"issues":[{"message":"must NOT have additional properties"}]}`.
- **Fix:** accept the pricing keys in the schema and return a typed `CALLER_PRICING_IGNORED` payload, consistent with `settle_elevator`.

### F10 — INFO — `sell_spot` bypasses the ranking in a default `--seed 1` run

- **Where:** `sell_spot` computes `enforceDelivery` via `effectiveDeliveryEnforcement` and, in the default `standard` config, returns `deliveryEnforcementEnabled: false`; the ranking block at `markets-tool-sell-spot.ts:306` is only reached when enforcement is true.
- **Probe:** `run/probe-basis.out.json` — `spotWithCallerBasis.data.deliveryEnforcementEnabled: false`, `buyer: null`.
- **Impact:** an agent that sells `sell_spot` by default does not exercise the buyer ranking at all; the rank loop lives in `get_elevator_matrix` / `haul_load` / `settle_elevator`. (Root cause documented in the sibling `32-delivery-enforcement-farmer` report.)
- **Fix:** fix the `hasDeliveryInfrastructure` omission so default runs enforce delivery and route through `rankHaulDestinations`, or document that spot sales are direct and ranking applies only to elevator deliveries.

### F11 — INFO — Full 365-day year not runtime-probed

- **Evidence:** a 1,460-tick year was not ticked in this pass (~40 min at ~1.6 s/tick). The settlement loop (rank → booking → haul → receipt → settle) and its cash/reputation delta are runtime-probed; season-scale claims are source-verified.
- **Fix:** add a scripted-season buyer-ranking scenario (`runSalesMechanicScenario`) that asserts a harvested lot settles to the ranked buyer at the ranked net, and run it in CI.

## Fix order

1. F1 (book-value clamp) — unblocks the ranking→cash link.
2. F3 (queue consistency) — makes ranked net authoritative.
3. F2 (competitor occupancy) — makes rival pressure real or documents it as static.
4. F4/F5 — reject caller pricing keys clearly and add a real basis source.
5. F6–F10 — dead helper, capacity cap, observation visibility, schema, default-run bypass.
