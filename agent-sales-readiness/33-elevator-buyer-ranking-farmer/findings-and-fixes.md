# Findings and fixes — elevator buyer ranking farmer

Severity-ranked findings from a source-verified audit of the net-revenue buyer-ranking loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher system wiring, haul work-order settlement, cash/receivables/NAV posting, buyer standing and the simulation systems. The intended fixed-seed dispatcher probe could not produce a runtime result: one attempt exited 1 with a canonical-JSON `undefined` error (the brief also documents injected `EIO reading .../rng.ts` and intermittent 9p I/O errors); no live model provider was used. Cash/profit claims rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Ranked buyer id is discarded at haul receipt; settlement credits generic `'elevator'`, so premium/basis and standing never reach the chosen buyer. | 7 |
| F-02 | **High** | Engine basis and buyer premiums never enter the production ranking: no basis in catalog, overrides never passed, premium-bearing direct channels filtered out. | 2, 3, 6 |
| F-03 | Medium-High | Caller price is explicitly rejected, but caller basis is unexpressible and silently defaults to zero — no rejection code or `ignoredArgs` entry. | 3 |
| F-04 | Medium-High | `createCompetitorSystem` moves NPC NAV/cash and fixed 40%-booked slots only; it never touches the player's booking queue or the market price used by ranking. | 4, 5 |
| F-05 | Medium | `rankHaulDestinations` is not a tool; the ranking is observable only through mutating haul/settle calls, and an explicit `dest` silently bypasses it. | 1, 6 |
| F-06 | Medium | Orientation has no pre-sale buyer economics view; `get_market_offers` lists ids only and observation has no elevator view. | 1 |
| F-07 | Medium | `elevatorQueueThroughput` is live but its wait is a tie-break behind freight-differentiated net revenue, so occupancy cannot change the top buyer. | 5 |
| F-08 | Medium | Published `selectElevatorBuyer`, `elevatorSettlementCents` and `logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU` have no live production caller. | 6, 8 |
| F-09 | Info (works) | Net-revenue ordering, four live ranking callers, caller-price rejection, and cash/NAV-settling elevator sale with graded line items. | 2, 3, 6, 8 |
| F-10 | Info (probe unavailable) | `--seed 1` dispatcher probe logged `run started` then exited 1 with `Canonical JSON does not allow values of type undefined`; brief documents EIO. | 8 |
| F-11 | Low | Doc/artifact drift: [[lat.md/validity-evidence#Baselines]] says the reference loses money on all seeds, but the committed JSON shows all three profitable. | 8 |

---

## F-01 — High — Ranked buyer identity is discarded at haul receipt

- **Evidence:** `haul_load` selects `dest = ranked[0]?.buyerId ?? 'elevator'` and binds a `haul_grain` work order whose `effectData.dest` is real (`src/farmbench/tools/registry/logistics.ts:330-344,403-414`). But `applyHaulWorkOrder` writes `storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID` unconditionally (`src/farmbench/engine/crop-haul.ts:70`; value `'elevator'` at `src/farmbench/engine/state/invariants.ts:368`). `settle_elevator` requires that value (`logistics.ts:585-595`), defaults `dest = lot.storageStructureId` (`:599-603`), and `ranked.find(offer => offer.buyerId === dest)` (`:611`) matches no catalog channel (`catalog/data/markets/markets.json:5,32,43,54,77`), so `premiumCents + basisCents` is zeroed (`:612-618`). `getReputationScore`/`recordSaleReputation` use the same generic id (`logistics.ts:627,894-898`; `markets.ts:539-543`).
- **Effect:** the top-ranked buyer receives no identifiable grain, no engine premium/basis and no sale standing. Ranking changes freight charged and the booking key, but not who is paid or credited. [[lat.md/community-welfare#Counterparty reputation]]
- **Fix:** persist `effectData.dest` on the received lot (new `buyerId`/`destinationId` field in `crop-haul.ts:62-76`), default settlement `dest` to it (`logistics.ts:599-603`), apply the persisted ranked offer's premium/basis, and reconcile `netRevenueCents` with `settlementTicket.netCents` (`logistics.ts:923-934,1007-1010`).

## F-02 — High — Basis and premiums never reach the production ranking

- **Evidence:** `ElevatorBuyerTerms` supports `basisCentsPerBu`/`premiumCentsPerBu` (`src/farmbench/engine/elevator.ts:342-360`) and `elevatorBuyerAlternatives` folds them into net revenue (`elevator.ts:456-459,472-481`). `rankHaulDestinations` fills basis only from `overrides?. [channel.id]?.basisCentsPerBu ?? 0` (`src/farmbench/tools/registry/logistics.ts:150`) and premium from the catalog `price_premium_pct` (`:141-149`). No production caller passes `overrides`: `logistics.ts:333-339`, `logistics.ts:604-610`, `markets.ts:244-253`, `storage.ts:745-753`; only `tests/unit/engine/markets-slot-depth.test.ts:495-506` does. `MarketChannelSchema` has no basis field (`catalog/schemas.ts:314-340`), and the only channels with premiums — `direct_csa` 22%, `food_hub` 8% (`markets.json:68,93`) — are removed by `channel_type !== 'direct'` (`logistics.ts:124-130`).
- **Effect:** every eligible buyer has the same market price (`logistics.ts:109-110,131-135`) and zero basis/premium; the winner is always the shortest-haul `spot_elevator` (18 km vs 28 km, `logistics.ts:68-80`). The persona's net-revenue-with-basis edge is inert despite [[lat.md/marketing-channels#Elevator and freight]] presenting these terms as live.
- **Fix:** add catalog/state-derived regional basis and include premium-bearing channels when their certification/crop gates pass; populate `premiumCentsPerBu`/`basisCentsPerBu` from the engine, not caller overrides, and add a seeded assertion that a basis/non-direct premium can flip the winner.

## F-03 — Medium-High — Caller basis has no surface and no explicit rejection

- **Evidence:** `sell_spot` rejects `priceCents` with `INVALID_SALE` (`markets.ts:185-193`), and `settle_elevator` ignores lot-path `priceCentsPerBu` and reports `ignoredArgs` (`logistics.ts:624,975`). By contrast `rankHaulDestinations`' `overrides` is a TypeScript-only parameter (`logistics.ts:98-107`) absent from tool schemas: fallback keys include `dest`, `quantityBu`, `deliveryDay`, `inspect`, `priceCentsPerBu` but no basis key (`src/farmbench/tools/input-schema-fallbacks.ts:230-234`). No `BASIS_REJECTED` code or ignored-arg entry exists in `settle_elevator` results (`logistics.ts:966-1011`).
- **Effect:** an agent trying to inject basis sees `basisCents: 0` with no feedback distinguishing "ignored" from "not a term". Only forward `type:'basis'` contracts accept `basisCentsPerUnit` (`markets.ts:879,914-916`), which this persona does not sign. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** add explicit basis args to the sale tool schemas and return `CALLER_BASIS_IGNORED` plus `ignoredArgs: ['basisCentsPerBu']`, or remove the override parameter and document basis as catalog-only; test that a caller basis cannot move price or cash.

## F-04 — Medium-High — Competitor occupancy is inert to queue and price

- **Evidence:** `createCompetitorSystem` is wired (`src/farmbench/runner/dispatcher.ts:400-404`; `engine/facade.ts:251-253`; `tick.ts:31`; `systems.ts:186-187`) but its tick writes only NPC `navCents`/`cashCents`/timestamps and regenerates `elevatorSlots` (`competitor-arena.ts:150-183`). Slot booking is a fixed `5000 × 40% = 2000` units/day for every day (`:21-23,88-112`). Ranking's `queuedBu` is the player's own `bookedDeliveryBu` (`logistics.ts:154-159,169-185`), and price is `marketPrice(...)` (`logistics.ts:109-110`). `clearSharedMarket`, which computes `elevatorQueueBu`, is called only by `validity/competitors.ts:15`, not the live season. Standard runs may have no `state.competitors` at all (`facade.ts:90-100,142-152`).
- **Effect:** filling a rival's slot cannot lengthen the quoted wait, flip the ranking, or move the price; the check the persona performs always reports no change. [[lat.md/events-markets#Supply shocks and competitors]]
- **Fix:** merge arena booked units into `rankHaulDestinations.queuedBu`, derive `bookedUnits` from behaviour/day instead of a 40% constant, and add a dispatcher test where raising `bookedUnits` changes both `queueWaitHours` and the chosen buyer.

## F-05 — Medium — Ranking is not exposed as a read tool and is bypassable

- **Evidence:** no `rank_haul*`/`buyer_alternatives` tool is registered; `logisticsToolEntries` (`logistics.ts:276-1081`) exposes only `haul_load`, `schedule_delivery`, `settle_elevator` and `file_disaster_aid_documents`. `haul_load` computes `ranked` only when `dest` is empty or `'best'` (`:330-340`), otherwise using the caller's `dest` verbatim. Offers appear only in mutation results (`:464-470`; `markets.ts:305-311`; `storage.ts:776-782`).
- **Effect:** an agent cannot shop offers before paying freight, and a guessed `dest` silently skips net-revenue selection with no `RANKING_BYPASSED` signal. [[lat.md/tool-domains#Registry groups]]
- **Fix:** register a read-only `rank_haul_destinations` tool returning full line items per offer; reject or flag explicit `dest` values that are not `ranked[0].buyerId`.

## F-06 — Medium — No pre-sale buyer view in observation or market reads

- **Evidence:** `get_market_offers` returns buyer ids and slots but no basis/freight/occupancy/net revenue (`observe.ts:1321-1356`); `get_market_prices` returns raw market state (`:743-752`). `buildObservation` (`observe.ts:667-...`) has no elevator buyer view; `visibleProfitOpportunities` (`profit-opportunities.ts:16-307,526-540`) has no ranking lever. `get_elevator_slots` shows arena slots (`foundation.ts:454-473`) that do not feed ranking (F-04).
- **Effect:** stage-1 orientation cannot be completed through observation alone; the agent must commit a haul to discover the offers. [[lat.md/tool-catalog#Observation and memory]]
- **Fix:** add an `elevator` observation view with ranked offers plus the **same-destination** arena occupancy, and a `rank_haul_destinations` opportunity with `enablingTool`.

## F-07 — Medium — Queue throughput is a tie-break, not a rank driver

- **Evidence:** `elevatorQueueThroughput` is correct and live (`elevator.ts:395-432`; called at `:482-487`), but the sort is `netRevenueCents` first and `queueWaitHours` only second (`:505-510`). Eligible buyers differ by freight (`logistics.ts:68-80,161-166`) with identical other terms (F-02), so net revenues never tie. Where the queue binds, it produces `DELIVERY_DEFERRED` (`logistics.ts:658-671`; `markets.ts:499-513`) and queue-idle cash (`:899-919`) from the player's bookings (`logistics.ts:643-657`).
- **Effect:** a busy buyer remains top-ranked with a longer wait; occupancy never changes the chosen destination. [[lat.md/marketing-channels#Elevator and freight]]
- **Fix:** subtract `queueIdleCostCents(wait)` in the offer's `netRevenueCents`, and unify the queue key used at rank and settlement (currently `channel.id` vs `lot.storageStructureId`).

## F-08 — Medium — Documented helpers are published but unwired

- **Evidence:** `selectElevatorBuyer` (`elevator.ts:514-528`) and `elevatorSettlementCents` (`elevator.ts:246-256`) appear in re-exports (`public/engine.ts:479,813`; `public/engine-markets.ts:38,40`) and tests only — no `src/` production caller. `logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU` (`:65`) is never read; the live 3 c/bu fee is private in `crop-haul.ts:12,31-42`. [[lat.md/marketing-channels#Elevator and freight]] names the first two as the choice/settlement path.
- **Effect:** an agent or integrator following the docs targets a selector and settlement helper that the dispatcher never executes.
- **Fix:** route the live paths through the documented helpers or delete/deprecate them; make both handling constants refer to one exported value.

## F-09 — Info (verified working, no fix required)

- Net-revenue ordering is implemented correctly: `elevatorBuyerAlternatives` computes gross, basis, premium, moisture discount, drying, freight and queue terms (`elevator.ts:447-503`) and sorts by `netRevenueCents` desc, `queueWaitHours` asc, `buyerId` (`:505-510`).
- It has live callers in `rankHaulDestinations` (`logistics.ts:161`) → `haul_load` (`:333`), `settle_elevator` (`:604`), `sell_spot` (`markets.ts:244`) and `store_root_crop` overflow (`storage.ts:745`); tests pin ordering (`tests/unit/engine/physical-delivery-hauling.test.ts:133-165`; `tests/unit/engine/markets-slot-depth.test.ts:448-507`).
- Caller price is rejected (`markets.ts:185-193`; `logistics.ts:624,975`), and lot settlement posts real cash (`markets.ts:419-445`), line-item ticket math (`elevator.ts:716-759`; `logistics.ts:923-934`) and reputation (`logistics.ts:894-898`).
- Cash and receivables are NAV buckets (`scoring.ts:357-359,372,381`); the committed reference year completes 365 days with profitCents +435,967 / +1,521,078 / +1,860,325 (`docs/reference/scripted-year-baseline.json:18-43`). [[lat.md/validity-evidence#Baselines]]

## F-10 — Info — fixed-seed dispatcher probe unavailable

- **Evidence:** one attempt of `bun run farmbench run --driver scripted_farm_year --seed 1` emitted `{"level":"info","message":"run started"}` then `Canonical JSON does not allow values of type undefined` and exited 1; that message originates at `src/farmbench/core/canonical.ts:89-92`. The shared brief additionally records `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p `Input/output error`.
- **Effect:** no seeded transcript of ranked offers, settlement cash or NAV was obtained; runtime claims in this audit are source- and artifact-verified only. No result was fabricated and no live provider was invoked.
- **Fix:** make the scripted driver's canonical state serialization omit `undefined` values (or fix the offending field) and re-run the probe, then commit the observed transcript as evidence.

## F-11 — Low — Validity-evidence prose drifts from the committed baseline

- **Evidence:** [[lat.md/validity-evidence#Baselines]] states the shipped script is "profitable on one of the three seeds" and later that the regenerated reference is "unprofitable on all three seeds", whereas `docs/reference/scripted-year-baseline.json:18-43` marks all three seeds `profitable:true`. The same doc notes fixed-cost/yield calibration is open.
- **Effect:** an agent or auditor relying on the prose cannot tell whether the profitability signal is real; it also obscures that the profitable reference uses `sell_spot`, not the ranked-buyer path (F-09).
- **Fix:** regenerate the baseline and the prose together, and split the artifact into path-specific reference rows (spot sale vs ranked elevator sale) so [[lat.md/validity#Calibration and performance]] bands cite the path they measure.

## Recommended fix order

1. **F-01** — carry the ranked destination into the received lot and settlement; without this, no buyer-ranking strategy can affect who is paid or credited.
2. **F-02, F-03** — give the engine real basis/premium data and a documented caller-basis rejection, so the ranking has something meaningful to rank and the agent can observe the policy.
3. **F-04, F-07** — connect competitor slot occupancy to the queue and put queue cost into net revenue, so a rival filling capacity actually moves the offer.
4. **F-05, F-06, F-08** — expose a read-only ranking tool and observation view, and wire or retire the documented dead helpers.
5. **F-10, F-11, F-09** — restore the fixed-seed probe, reconcile docs with the committed artifact, and add a ranked-buyer counterfactual asserting cash/NAV parity with the quoted net revenue.
