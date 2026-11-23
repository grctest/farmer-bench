# Findings and fixes — haul booking queue farmer

Severity-ranked findings from a source-verified audit of the slot-constrained hauled-grain loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, work-order binding, night settlement and schema fallbacks were checked. A fixed-seed (`--seed 1`) dispatcher probe **ran successfully in this run** (`createRun → createSession → invokeTool`); its exact observed values are quoted below and in the stage docs, and nothing is fabricated. The brief documents EIO/9p flakiness that did not recur here; that caveat is retained as F-13. No live model provider was invoked. Profit claims rest on the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Default `standard` runs disable delivery enforcement; the profitable reference year never books, hauls or pays freight. | 1, 5, 8 |
| F-02 | **High** | `rankHaulDestinations` buyer ids do not match `schedule_delivery`'s default `elevator` id; a ranked `best` haul after a default booking returns `SLOT_REQUIRED` (probe-confirmed). | 3, 5 |
| F-03 | Medium-High | Queue wait is self-referential, normally zero and not persisted; haul-time queue idle is reported but not charged. | 4 |
| F-04 | Medium | Missed-window standing writes `counterpartyStanding`, but elevator settlement prices off a separate reputation score — standing does not feed this buyer's terms. | 6, 7 |
| F-05 | Medium | No pre-booking slot / queue / freight view and no haul enabling opportunity in observation or `visibleProfitOpportunities`. | 1 |
| F-06 | Medium | Miss penalty is a deferred fund marker, only charged if the agent later sells to the same buyer; no delivery-miss alert. | 6, 7 |
| F-07 | Medium-Low | Doc-named helpers (`elevatorSettlementCents`, `selectElevatorBuyer`, grade table, storage-carry, mixing grade, intake ceiling, logistics handling constant) have no live production callers. | 3, 8 |
| F-08 | Medium | No-lot `settle_elevator` calculator accepts caller-supplied price and returns a `settlementCents` figure with no state mutation. | 8 |
| F-09 | Medium | Cap is enforced per `dest` label, not per physical elevator; 5,000 bu can be booked under several ids all mapping to one receiving lot. | 2, 3 |
| F-10 | Low | `haul_load` binds but does not activate the `haul_grain` work order; `enablingTool` is advisory only. | 5 |
| F-11 | Medium | `[[lat.md/validity-evidence#Baselines]]` prose contradicts the committed baseline artifact (all three seeds profitable). | 8 |
| F-12 | Info (works) | Verified working: cap rejection, booking mutation, freight/cash posting, work-order binding, night miss detection + notice + penalty, caller-price rejection, real cash/NAV settlement, tool registration. | all |
| F-13 | Info | Fixed-seed probe available this run; documented EIO/9p flakiness retained as an environmental caveat. | all |

---

## F-01 — High — the profitable reference year never exercises the hauled-slot mechanic

- **Evidence:** `deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:54-81`) returns false unless `state.elevator` exists, `configId` contains `'delivery'`, or an override key is set. A fixed-seed `createRun({seed:'1'})` probe returned `{configId:'standard', hasElevator:false, enforcementDefault:false}`. `scripted_farm_year` sells with `sell_spot {scheduleHaul:true}` only (`src/farmbench/runner/scripted.ts:604-609`), and `markets.ts:223-224,270-314` reads that flag only when enforcement is true. Grep confirms no shipped driver calls `schedule_delivery`, `haul_load` or `settle_elevator`.
- **Effect:** the committed year (`docs/reference/scripted-year-baseline.json`: seed 1 profit +435,967¢, seeds 2/3 also profitable) monetizes direct spot sales with no slot booking, freight or queue. The persona's edge is real in isolation but is not demonstrated or scored anywhere; an agent has no reference trajectory to learn from.
- **Fix:** add a delivery-enabled driver/config (`state.elevator` or `configId:'...delivery...'`) whose season calls `schedule_delivery → haul_load → activate_work_order → settle_elevator`, publish its score band next to the baseline artifact, and add a seeded counterfactual asserting NAV changes when slots/queue bind. [[lat.md/validity-evidence#Baselines]]

## F-02 — High — ranked destination ids break same-day booking binding

- **Evidence:** `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:92-167`) returns `buyerId:'spot_elevator'` for corn (probe: net 2,280,020¢ vs `coop_contract` 2,268,920¢). `haul_load` selects `ranked[0]?.buyerId` when `dest` is omitted/`'best'` (`:341-344`). `schedule_delivery` defaults to `dest='elevator'` (`:487`), and `bookedDeliveryBu` keys on exact `productId === dest` (`:176-184`). Probe: after `schedule_delivery {deliveryDay:1, bushels:5000}` (booked under `elevator`), `haul_load {dest:'best'}` → `SLOT_REQUIRED {dest:'spot_elevator', bushels:5000, booked:0}`; with `dest:'elevator'` the same haul was `OK` (`freightCents:19980`).
- **Effect:** ranking genuinely changes the chosen buyer, but the change invalidates the booking the tool just made. The agent must know to book the exact catalog id in advance — information no read tool exposes before booking (F-05).
- **Fix:** canonicalize destination ids in `bookedDeliveryBu`, `schedule_delivery` and `rankHaulDestinations`, or map the ranked `buyerId` back to the booked label inside `haul_load`; return `BOOKING_DEST_MISMATCH` with the expected id when they disagree. Add a seeded integration test that a `best`-ranked haul succeeds after a single default booking. [[lat.md/marketing-channels#Elevator and freight]]

## F-03 — Medium-High — queue wait is self-referential and mostly cosmetic

- **Evidence:** `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:395-432`) is live only through `elevatorQueueCost` (`:126-151`) and `elevatorBuyerAlternatives` (`:482`). `haul_load` computes `queuedBu = max(0, booked - bushels)` (`logistics.ts:374`) after a covering booking, and `settle_elevator` computes `queuedBu = max(0, bookedDeliveryBu(...) - quantity)` (`:643-652`) **after** `haul_load` consumed the bookings (`:381-402`). Unloading capacity is 500 bu/h × 10 h = 5,000 bu (`elevator.ts:26-28`), exactly `ELEVATOR_DAILY_BU_CAP` (`logistics.ts:62`). Probe: haul and settle both reported `queuedBu:0, queueWaitHours:0, queueIdleCents/queueCostCents:0`. `haul_load` returns `queueIdleCents` in `data` (`:461`) but posts only freight (`:421-447`).
- **Effect:** a well-formed single-day booking can never defer (`deferredOfferedBu` stays 0), so the "queue wait delays settlement" contract is effectively unreachable. The reported wait does not move cash at haul time, and no queue backlog is persisted in `FarmState`.
- **Fix:** model a per-destination/day receiving backlog on the state seam, feed it from `schedule_delivery`, consume it in `haul_load`/`settle_elevator`, and read it in `rankHaulDestinations`; post `queueIdleCents` to the ledger at haul time; add a seeded overbooked-queue test asserting `DELIVERY_DEFERRED` and a cash debit. [[lat.md/machinery-labor#Fuel and logistics]]

## F-04 — Medium — missed-window standing does not feed this buyer's elevator terms

- **Evidence:** `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:568-635`) writes `extendedSystems.marketSalePaths.counterpartyStanding[buyer]` via `deliveryWindowStandingDelta` (`:599-601`). `settle_elevator` passes `counterpartyScore: getReputationScore(state, dest)` into `settledLotPriceCents` (`src/farmbench/tools/registry/logistics.ts:627,761`), and `getReputationScore` reads the separate `state.reputation` graph (`src/farmbench/engine/reputation.ts:95-100`). `counterpartyStanding` is consumed only by direct/forward/livestock paths (`src/farmbench/engine/direct-channels.ts:23-43`; `src/farmbench/engine/marketing-contracts.ts:596,873`; `market-channels.ts:518`) — all out of this persona's scope. It is readable via `get_market_standing` (`market-channels.ts:184-203`).
- **Effect:** the agent sees "standing fell" but the elevator price (the ±5% reputation band) is unchanged; on-time hauling also cannot raise the priced score, because `recordSaleReputation` uses only revenue (`reputation.ts:154-161`). The "missed windows hitting standing → buyer terms" promise is half-wired for the lane being audited.
- **Fix:** pass `counterpartyStanding[dest]` into `settledLotPriceCents` for elevator sales, or make `applyDeliveryWindowMisses` also call `adjustReputation`; factor punctuality into `recordSaleReputation`; mirror standing into `Observation` with an enabling link to `get_market_standing`. [[lat.md/marketing-channels#Direct channels]]

## F-05 — Medium — no pre-booking slot, queue, freight or buyer-terms read

- **Evidence:** `Observation` (`src/farmbench/engine/observe.ts:444-612`) has `capacity` (scheduler machine/crew slots, `:455-462,1114-1118`) but no elevator slot/queue/freight fields; `buildObservation` (`:667`) exposes `opportunities` from `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:16-160`), which lists no `haul_load`/`schedule_delivery`/`settle_elevator` lever. The apiary `buyerStanding` field (`:222,760`) is species-specific. `get_market_standing` exists (`market-channels.ts:184-203`) but observation does not link to it.
- **Effect:** the agent cannot rank destinations or see remaining slots before acting; discovery costs rejected tool calls and guesswork about ids (F-02).
- **Fix:** add an `elevatorSlots`/`haulQuotes` observation slice populated from `bookedDeliveryBu` and `rankHaulDestinations`, and a `hauled_sale` opportunity with `tool:'schedule_delivery'`. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tools#Observations]]

## F-06 — Medium — miss penalty is deferred and unalerted

- **Evidence:** `applyDeliveryWindowMisses` only writes `funds[deliveryMissKey(buyer)] += bushels` (`market-system.ts:612-624`); `deliveryMissPenaltyCents` prices it at 8¢/bu (`:546,554-561`) and `settledLotPriceCents` reduces the next sale's price (`src/farmbench/engine/market-sale-paths.ts:123-135`), after which `settle_elevator` clears the key (`logistics.ts:943-945`). No notice beyond the generic `DELIVERY_WINDOW_MISSED` item (`:602-609`) and no `buildObservation` alert exists.
- **Effect:** a miss that is never followed by a sale to that buyer costs nothing; the agent gets no labelled alert telling it a penalty is pending.
- **Fix:** post a receivable/cash debit at the night of the miss, add a `deliveryMissedAlerts()` observation source with `enablingTool:'schedule_delivery'`, and test that a miss lowers terminal NAV in a seeded season. [[lat.md/events-markets#Markets and prices]]

## F-07 — Medium-Low — doc-named helpers with no live production caller

- **Evidence:** caller traces across `src/`/`tests/` show no production callers for `elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:246-256`), `selectElevatorBuyer` (`:514-528`), `gradeDiscountTableCents`/`gradeDiscountCents` (`:259-267`), `storageCarryVsSpot` (`:765-812`), `binGradeAfterMixing` (`:663-680`), `harvestIntakeCeiling` (`:857-886`), and the logistics `ELEVATOR_HANDLING_CENTS_PER_BU` (`src/farmbench/tools/registry/logistics.ts:65`; the live 3¢/bu fee is the local constant at `src/farmbench/engine/crop-haul.ts:12,32`). All appear only in tests/public re-exports, yet `[[lat.md/marketing-channels#Elevator and freight]]` presents several as the settlement path. The live grade path is `gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:48-54` → `logistics.ts:850`).
- **Effect:** documentation overstates which helpers bind a haul; an agent reading the docs would chase dead lookups and may misjudge where grade/freight math is applied.
- **Fix:** wire the useful helpers (e.g. `storageCarryVsSpot`, `binGradeAfterMixing`) into the live settlement/booking path, or mark them explicitly as published legacy lookups in `[[lat.md/marketing-channels#Elevator and freight]]` and delete the uncalled handling constant.

## F-08 — Medium — no-lot calculator accepts caller price and mutates nothing

- **Evidence:** `settle_elevator`'s branch with no `lotId` computes `settlementCents = quantityBu*priceCentsPerBu - discountCents - dryingCents` and returns `{code:'OK', data:{settlementCents, calculator:true}}` with the untouched `state` (`logistics.ts:566-577`). The lot path deliberately ignores `priceCentsPerBu` (`:619-626`, `:975`); probe confirmed `ignoredArgs:['priceCentsPerBu']` and `revenueCents:460000` at the engine quote of 460¢.
- **Effect:** a caller can obtain a self-authored `settlementCents` value that never posts cash — a notice-only seam that could be mistaken for a real sale. It is the one place a caller price is not rejected.
- **Fix:** return `code:'PREVIEW_ONLY'` with no `settlementCents` label that implies settlement, and document that only the lot path settles; add a test that the calculator path leaves `finance.cashCents` and the ledger unchanged.

## F-09 — Medium — cap is per label, not per physical elevator

- **Evidence:** `bookedDeliveryBu` filters on exact `item.productId === dest` (`logistics.ts:176-184`); `ELEVATOR_RECEIVING_STRUCTURE_ID = 'elevator'` (`src/farmbench/engine/state/invariants.ts:368`) and `applyHaulWorkOrder` always writes that id regardless of `dest` (`crop-haul.ts:65-76`). `rankHaulDestinations` emits `spot_elevator`/`coop_contract` ids (`logistics.ts:131-160`).
- **Effect:** a 5,000 bu booking under each of `elevator`, `spot_elevator` and `coop_contract` is accepted, yet all hauls land in one elevator lot — the nominal 5,000 bu/day cap is bypassable across labels.
- **Fix:** map every catalog buyer id to its receiving structure in `bookedDeliveryBu` and `schedule_delivery`, and enforce the cap against that canonical key.

## F-10 — Low — haul work order is bound but not activated

- **Evidence:** `haul_load` returns `enablingTool:'activate_work_order'` (`logistics.ts:453-454`) after `createOperationWorkOrder` (`registry-work-orders.ts:172`); the grain moves to elevator storage only when the work order completes via `applyHaulWorkOrder` (`crop-haul.ts:16-78`). No activation is triggered inside `haul_load`.
- **Effect:** an agent that stops after `haul_load` sees freight charged and a work-order id but no payable elevator lot; `settle_elevator` then returns `NOT_AT_ELEVATOR` (`logistics.ts:585-595`).
- **Fix:** auto-activate when capacity allows, or surface a single combined `book_and_haul` tool; at minimum include the exact `activate_work_order` arguments in the result data. [[lat.md/tool-domains#Work-order tools]]

## F-11 — Medium — baseline prose contradicts the committed artifact

- **Evidence:** `[[lat.md/validity-evidence#Baselines]]` (`lat.md/validity-evidence.md:11`) says the script is "profitable on one of the three seeds" and later "the regenerated reference is therefore unprofitable on all three seeds". `docs/reference/scripted-year-baseline.json` records `profitable:true` for seeds 1/2/3 with `profitCents` 435,967 / 1,521,078 / 1,860,325.
- **Effect:** readers cannot tell whether the reference year clears a profitability floor; the hauled-grain stage has no trustworthy economic baseline to compare against.
- **Fix:** reconcile the prose with the artifact (regenerate if needed) and state seed-by-seed profits; enforce a documented profitability floor in `scripts/check-reference-year.ts` once calibration supports it. [[lat.md/validity#Calibration and performance]]

## F-12 — Info (works) — verified working mechanics

- **Evidence (source + probe):** `schedule_delivery` cap/next-day rejection (`logistics.ts:479-551`) and `haul_load` booking requirement (`:345-363`) — probe 5,000 bu `OK`, next bu `SLOT_FULL {nextAvailableDay:2}`; booking mutation into `state.scheduled` (`:536-551`); freight posted `debit marketing / credit cash` with recomputed `finance.cashCents` (`:421-447`) — probe `freightCents:19980`; work-order binding with `enablingTool` (`:403-454`); night miss detection, notice, standing and penalty fund (`market-system.ts:568-635`) pinned at `tests/unit/engine/physical-delivery-hauling.test.ts:238-263`; caller-price rejection on the lot path (`logistics.ts:619-626,975`) — probe `ignoredArgs:['priceCentsPerBu']`; real cash settlement into NAV (`logistics.ts:858-1012`, `docs/reference/scripted-year-baseline.json`, seed 1 NAV 21,166,000→21,601,967¢); tool registration (`registry.ts:141`) and 1,460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]
- **Effect:** the loop is not cosmetic when explicitly invoked — slots, freight, booking, missed windows and cash settlement are genuine state effects.
- **Fix:** none required; preserve these behaviors while fixing F-01–F-11.

## F-13 — Info — fixed-seed probe available this run; EIO caveat retained

- **Evidence:** the intended probe was attempted once and **succeeded** on `node_modules/.bin/bun -e` with `createRun({seed:'1'}) → createSession → invokeTool`; outputs are quoted in F-02, F-03, F-08, F-12 and the stage Evidence sections. The brief records that bun intermittently fails with `EIO reading ".../src/farmbench/core/rng.ts"` on the shared 9p mount; that failure did not recur in this attempt, so runtime reproducibility remains environment-dependent rather than proven absent.
- **Effect:** findings rest on source-verified caller chains plus a successful fixed-seed dispatcher probe and the committed baseline artifact; no probe result was fabricated and no live model provider was used.
- **Fix:** re-run the same fixed-seed probe in CI on a stable filesystem before treating runtime evidence as durable; keep source caller traces as the primary evidence because the mount can become unreadable again.

## Recommended fix order

1. **F-01, F-02** — ship a delivery-enabled 365-day driver and unify destination ids so a ranked haul binds the booking it just made (without this, there is no season to audit).
2. **F-03, F-05** — make queue backlog a real persisted state that can defer and charge, and surface slots/queue/freight/buyer terms plus a haul enabling opportunity in observation.
3. **F-04, F-06** — make missed-window standing move the price the elevator actually pays, and collect the miss penalty at the night it occurs with an actionable alert.
4. **F-08, F-09, F-10** — close the caller-price calculator seam, canonicalize the cap across buyer labels, and make the haul work order reach an elevator lot without a manual second call.
5. **F-07, F-11** — reconcile docs with live callers and with the committed baseline artifact so the audit trail is accurate.
6. **F-13** — re-run the fixed-seed probe on a stable mount and add a hauled-year counterfactual; keep F-12's verified mechanics as regression assertions.
