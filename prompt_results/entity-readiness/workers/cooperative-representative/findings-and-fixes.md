# Findings and fixes — cooperative representative

Ranking: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/document/helper drift.

All findings are **source-verified** against current `src/`; runtime is **not re-probed**. Evidence basis: seed 1, `standard`, default opening state, 365-day horizon.

## Critical

### OB-CR-01 — Same bushels patronized twice, minting cash and equity
`deliver_to_coop` credits patronage at delivery (`tools/registry/community.ts:227-268`); `patronageNight` re-credits 0.5% of `crop_sales + livestock_sales` on day 365 (`engine/finance/transfers-night.ts:51-127`), and that ledger balance already contains the co-op sale posted by `sellSpotLot` (`engine/markets.ts:748-759`). Both increment `coop.equityCents`, `cashPatronageCents`, `cash` and the `coop_equity` ledger asset, so NAV (`engine/scoring.ts:150-151`) is inflated. No invariant detects it (`engine/state/invariants.ts#assertStateInvariants`).

**Fix:** In `engine/finance/transfers-night.ts#patronageNight`, compute `eligibleCents` from a dedicated co-op-delivery volume/ledger seam (e.g. `coop.cashPatronageCents` already paid × 2 or a new `coop.marketingEligibleCents`) and exclude revenue whose patronage was already posted; alternatively remove the immediate patronage postings in `tools/registry/community.ts#deliver_to_coop` and let Night be the single writer. Add `assertCoopState` in `engine/state/invariants.ts` tying `coop.equityCents` to the `coop_equity` ledger balance and `lastPatronageYearIndex` to one settlement per year.

- Positive regression: deliver 1000 bu once, advance to day 365; `coop.equityCents`, `cash` and `coop_equity` increase by exactly one 5000c patronage split (2500c cash + 2500c equity at 5c/bu, 50/50).
- Negative regression: repeat the same delivery and Night sweep; a second 2500c equity credit or 2500c cash credit fails the test, as does any `coop.equityCents` ≠ `coop_equity` ledger balance.

## High

### OB-CR-02 — Co-op delivery bypasses grade, moisture, residue and dockage truth
`deliver_to_coop` calls `sellSpotLot` with raw `marketPrice` and `dryingFeeCents = 0` (`tools/registry/community.ts:205-226`). It never reads `lot.grade`, `lot.moisturePct`, residues, withdrawal clocks or `neighbourSaleBlock` (`engine/community.ts:203-260`). `sellSpotLot` caps price at 2× quote but otherwise honours the caller price (`engine/markets.ts:697-705`), so a non-conforming lot gets full spot plus patronage. `sell_spot` instead applies `settledLotPriceCents`, shrink, drying, severe-moisture refusal and buyer standing (`tools/registry/markets-tool-sell-spot.ts:142-395`); `buildSettlementTicket` (`engine/elevator.ts:755`) is unused by the co-op path.

**Fix:** In `tools/registry/community.ts#deliver_to_coop`, derive price from `spotQuoteForLot(state, lot.id).priceCentsPerUnit` (`engine/markets.ts:586`), route through `buildSettlementTicket` (`engine/elevator.ts#buildSettlementTicket`) with grade/moisture dockage, call `neighbourSaleBlock`/food-safety gates before mutation, and base patronage on the net conforming bushels. Return specific rejection codes and enabling tools on failure.

- Positive regression: conforming lot settles at grade-adjusted quote with published dockage and earns patronage on conforming bushels only.
- Negative regression: wet/high-residue or low-grade lot is refused with a specific code, inventory unchanged, no cash, no equity, no patronage.

### OB-CR-03 — Co-op delivery obligation not bound; default booked to elevator
`scheduleHaulBooking` canonicalizes `coop_contract` to `elevator` (`tools/registry/logistics.ts:114,442,463`), so `applyDeliveryWindowMisses` (`engine/market-system.ts:645-757`) debits cash and docks `counterpartyStanding['elevator']`, never `coop_contract`. `deliver_to_coop` does not consume any `kind:'delivery'` booking and checks `delivery_miss:coop_contract` (`community.ts:269-279`), a funds key no booking path writes.

**Fix:** Preserve the ranked buyer on the scheduled item (add `rankedBuyerId` to `ScheduledItemState` in `engine/state/types.ts` and set it in `scheduleHaulBooking`); have `applyDeliveryWindowMisses`, `deliveryMissKey` and `getBuyerStanding` use that key. Make `deliver_to_coop` consume matching `kind:'delivery'` bookings (or require an active `coop_contract` contract) before posting.

- Positive regression: a booked co-op delivery fulfilled by `deliver_to_coop` clears the booking, posts no penalty, and a missed booking raises `DELIVERY_WINDOW_MISSED` for `coop_contract` with one 8c/bu debit.
- Negative regression: after a missed co-op booking, `counterpartyStanding['elevator']` is unchanged and `counterpartyStanding['coop_contract']` decreases; a second delivery cannot replay the same penalty.

### OB-CR-04 — Capital calls are self-authored and misses carry no consequence
`coop_capital_call` and `schedule_coop_capital_call` accept a caller `callPct` and due date (`tools/registry/finance.ts:1271-1460`); `capitalCallCents` bounds only 0..1 (`engine/coop.ts:87-95`). `COOP_CAPITAL_CALL_KIND` has no producer except the agent tool (`engine/coop-system.ts:32`, `finance.ts:1441`) and no event catalog entry. `settleDueCoopCapitalCalls` only defers up to three times (`coop-system.ts:75-104`), with no standing, equity or default effect.

**Fix:** Derive call percentage, due date and amount from co-op state/catalog bounds inside `engine/coop-system.ts`, add an event/engine producer that schedules calls (e.g. from `engine/events.ts` or a year-boundary rule), ignore caller `callPct`/`dueDay` (report in `ignoredArgs`), and apply a published standing/equity penalty plus a `COOP_CALL_DEFAULT` notice after the deferral cap with a public `pay_coop_call` recovery tool.

- Positive regression: an engine-scheduled call appears in `get_upcoming_obligations`, posts once on its due day, and a paid call raises equity without a standing hit.
- Negative regression: a caller-supplied `callPct = 1` and arbitrary `dueDay` are ignored; an unpaid call after the deferral cap reduces standing/equity exactly once and is recoverable via a public tool.

### OB-CR-05 — Three disconnected standing stores; named classifier absent
Neighbour `neighbour-coop.standing = 50` (`catalog/data/community/neighbours.json`), `COUNTERPARTY.coop = 'coop'` but no `coop_contract` key (`engine/reputation.ts:18-28`), and `marketSalePaths.counterpartyStanding['coop_contract']` initialized to 70 (`tools/registry/community.ts:277`). `deliver_to_coop` writes only the third and reads none for price/terms. The prompt-named `engine/negotiation.ts#counterpartyKind` function does not exist (only a session field at `:224`).

**Fix:** Add a `coop_contract` counterparty key to `COUNTERPARTY` (or an explicit alias), implement `counterpartyKind(counterpartyId)` in `engine/negotiation.ts` classifying co-op buyer vs NPC farm, and make `deliver_to_coop` resolve one standing authority (reputation + delivery standing via `engine/buyer-standing.ts#getBuyerStanding`) and apply `counterpartySalePriceCents` or `communityTermsMultiplier`. Mirror co-op standing into `neighbours[].standing` through `adjustNeighbourStanding` so `get_community` reflects it.

- Positive regression: high standing earns a visible better co-op price/terms; low standing earns worse terms or a specific suspension code.
- Negative regression: a caller-supplied `standing`/`premium` argument is ignored and a low-standing member cannot receive the trusted price.

### OB-CR-06 — No premium above spot on the co-op channel
`coop_contract` catalog entry has no `price_premium_pct` (`catalog/data/markets/markets.json`) and `deliver_to_coop` pays raw `marketPrice` (`community.ts:205-208`). `sell_direct` applies a standing-scaled premium but rejects `coop` channel types (`tools/registry/market-channels.ts:336-348`). The 5c/bu patronage is a separate distribution, not a delivery premium.

**Fix:** Publish a co-op premium in the channel catalog and price `coop_contract` deliveries from `spotQuoteForLot` × `(1 + premium)` with a standing-derived band; either extend `sell_direct` to accept `coop` type explicitly or add a dedicated co-op settlement path that keeps the quality gates of OB-CR-02.

- Positive regression: a trusted member receives a price above the grade-adjusted spot by the published premium.
- Negative regression: a blacklisted/low-standing member receives no premium or a specific `BUYER_SUSPENDED` rejection; the premium is never caller-settable.

## Medium

### OB-CR-07 — 4.2 km neighbour vs 28 km haul distance; no bounded co-op capacity
`neighbour-coop` is 4.2 km north, but `HAUL_DISTANCE_KM.coop_contract = 28` (`tools/registry/logistics.ts:95`, `engine/task-assignments.ts:242`) and `deliver_to_coop` has no capacity check. The catalog `coop_contract` has no `daily_capacity_units`.

**Fix:** Derive co-op haul distance from `neighbours.json` via `findNeighbour(state, 'neighbour-coop').distanceKm`, publish a co-op receiving cap in the channel catalog, and enforce it in `deliver_to_coop` (`SLOT_FULL` with published `capacityBu`).

- Positive regression: co-op freight uses 4.2 km and deliveries above the published cap return `SLOT_FULL`.
- Negative regression: `npc-prairie` never inherits the co-op distance or terms.

### OB-CR-08 — Co-op failure/call autonomy is agent-triggered; no standing consequence
`record_coop_failure` is a member tool (`tools/registry/finance.ts:1464-1496`); no event references co-op (`catalog/data/events`, `engine/events.ts`). `writeDownCoopFailure` zeroes equity and the ledger asset but leaves shares and standing intact (`engine/coop-system.ts:205-226`).

**Fix:** Add an engine/event producer for co-op failure and calls, apply a bounded standing/reputation hit through `adjustNeighbourStanding`/`adjustReputation`, clear or lock membership shares on failure, and publish a recovery path.

- Positive regression: a rolled failure event writes equity down once, docks co-op standing, and surfaces `COOP_FAILURE` with an enabling tool.
- Negative regression: the same failure year cannot write down twice, and the member cannot silently trade at trusted terms afterward.

### OB-CR-09 — Observation omits co-op standing, haircut value and next action
`Observation.coop` exposes raw `equityCents`, `membershipShares`, `capitalCallCents`, optionally `cashPatronageCents` (`engine/observe.ts:1363-1369`, `:1789-1800`). It omits the haircut value, standing/band, and a next enabling tool; the `coop_capital` lever is available but not co-op-specific about prerequisites.

**Fix:** In `engine/observe.ts#buildObservation`, add `valueCents: coopEquityValueCents(...)`, `standing`/`band` from the resolved co-op authority, and `enablingTool` (e.g. `join_coop` / `schedule_coop_capital_call` / `deliver_to_coop`) with a concrete prerequisite string.

- Positive regression: an agent with no membership sees `join_coop` as the next action; a member with a due call sees its amount and tool.
- Negative regression: no caller-supplied value enters the observation; the block is absent when no co-op seam exists.

### OB-CR-10 — Advisory-only co-op helpers have no live callers
`retainedMarginCents` (`engine/coop.ts:73-84`), `communityStandingNavHint` (`engine/community.ts:1015-1017`) and `coopStandingNavHint` are exported but never called by production, settlement or observation.

**Fix:** Either wire them into the co-op settlement/observation path (e.g. retained margin into `buildSettlementTicket`, standing hint into `buildObservation`) or remove them from the public engine surface and label them advisory in `lat.md/community-welfare.md`.

- Positive regression: a wired helper changes a ledger/NAV/observation value in a fixed-seed run.
- Negative regression: removing an unwired helper does not change any golden hash or observable.

## Low

### OB-CR-11 — Fallback schema drift for co-op tools
`deliver_to_coop`, `schedule_coop_capital_call` and `record_coop_failure` have no `TOOL_ARG_KEYS_BY_NAME` entry (`tools/input-schema-fallbacks.json`), so their handler keys validate only through the merged `COMMON_TOOL_ARG_KEYS`; `get_coop_equity` advertises `equityCents`/`haircutPct` though the handler ignores them.

**Fix:** Add explicit per-tool key sets in `tools/input-schema-fallbacks.json` for the three tools and move ignored keys from `get_coop_equity` into a documented `ignoredArgs` response (as `finance.ts:1179-1192` already reports).

- Positive regression: a provider can send `lotId`, `bushels`, `dueDay`, `dueYearIndex`, `callPct` through the exported schema and reach the handler.
- Negative regression: a tool whose handler ignores a key does not advertise it as writable.

### OB-CR-12 — Two patronage rate authorities
`COOP_PATRONAGE_CENTS_PER_BU = 5` (`engine/coop.ts:23`) is used only by `deliver_to_coop`, while `coopPatronageCents(eligibleCents, 0.005)` hard-codes a 0.5% rate in `engine/finance/transfers-night.ts:59` (`coop-system.ts:19-24`). The published rate is not a single authority.

**Fix:** Collapse to one catalog-backed rate used by both paths after OB-CR-01 removes the double credit.

- Positive regression: both paths price the same delivered bushels identically.
- Negative regression: changing the catalog rate changes both readouts; no hard-coded 0.005 remains.

### OB-CR-13 — `leave_coop` leaves a reusable empty seam and no standing effect
`leave_coop` zeroes equity/shares but keeps `extendedSystems.coop`, so `join_coop` can re-enter in the same tick with no cooldown or standing/reputation consequence (`tools/registry/finance.ts:1501-1559`).

**Fix:** Record a departure year/day and standing penalty in the co-op seam, gate re-entry, and expose the departure in `get_coop_equity`/observation.

- Positive regression: after leaving, re-joining is blocked until the published cooldown and standing reflects the departure.
- Negative regression: departure cannot restore forfeited equity or mint cash.
