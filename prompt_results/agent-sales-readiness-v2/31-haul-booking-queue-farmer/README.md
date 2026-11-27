# Haul booking queue farmer — agentic readiness audit (v2)

This folder audits whether an agent playing the **five-thousand-bushel daily-slot, freight and queue-wait strategy** can turn hauled grain into real cash, receivables, NAV and buyer standing over a full 365-day season through FarmBench's public tool surface. The agent checks remaining slots and freight, ranks destinations, books a delivery, hauls the load, deliberately overbooks one day, and verifies that a missed window changes standing and the terms the buyer pays. It does not contract forwards or use direct channels. Every mechanic was re-derived from **current** source rather than copied from the v1 audit; where a v1 gap has since been fixed, that is recorded in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-v1).

## Scope and method

- Grounded in `README.md` and the non-test topic docs [[lat.md/events-markets]], [[lat.md/marketing-channels]], [[lat.md/machinery-labor]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]] and [[lat.md/finance]].
- Opened every section-4 symbol in source and traced **all** callers across `src/` and `tests/`, plus dispatcher registration, booking binding, night miss detection, ledger postings and the committed reference artifact.
- One fixed-seed (`--seed 1`) CLI probe was attempted; it failed with injected `EIO reading .../cli.ts` errors and a transient missing-module error on three retries. No probe result is fabricated; findings rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked. See F-09.

## Verdict

**Partially ready.** The slot cap, canonical booking, freight posting, ranked destination, queue idle cost and standing-to-price path are live in current source, but **nothing in the committed 365-day reference demonstrates the hauled-slot path**: the shipped driver books no `schedule_delivery`, performs no `haul_load`/`settle_elevator`, and no observation surface exposes slots, queue depth or freight before booking.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Reads expose prices and lots; new `get_elevator_matrix` shows ranked offers, but `buildObservation` has no slot/queue/freight view or haul enabling opportunity. |
| 2. Daily cap | [stage-2-daily-cap.md](stage-2-daily-cap.md) | 5,000 bu cap enforced on booking and haul with a canonical receiving key across buyer labels. |
| 3. Destination ranking | [stage-3-destination-ranking.md](stage-3-destination-ranking.md) | `rankHaulDestinations` is live in four callers and changes the booked destination; several doc-named ranking helpers remain dead. |
| 4. Queue | [stage-4-queue.md](stage-4-queue.md) | Queue throughput is live, competitor occupancy now feeds it, and idle cost is posted to cash — but a clean single-day booking still defers nothing. |
| 5. Booking | [stage-5-booking.md](stage-5-booking.md) | Booking and freight mutate real state; the `haul_grain` work order is bound but not auto-activated. |
| 6. Missed windows | [stage-6-missed-windows.md](stage-6-missed-windows.md) | Night miss detection writes standing and a deferred penalty fund with a notice; no immediate cash debit or dedicated alert. |
| 7. Standing | [stage-7-standing.md](stage-7-standing.md) | Standing now averages into the elevator settlement score; no observation mirror or enabling link. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash settlement exists when explicitly invoked, but no hauled-year driver/artifact and the prose baseline drifts from the JSON. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09, severity-ranked, plus verified fixes and recommended order. |

## Cross-cutting facts

- The cap is `ELEVATOR_DAILY_BU_CAP = 5000` (`src/farmbench/tools/registry/logistics.ts:82`), applied by `schedule_delivery` (`logistics.ts:753-780`) and by `haul_load` through `bookedDeliveryBu` (`logistics.ts:581-599`); both route through `canonicalDeliveryDest` (`logistics.ts:108-120,275`) so `spot_elevator`/`coop_contract` share one receiving key. [[lat.md/marketing-channels#Elevator and freight]]
- `rankHaulDestinations` (`logistics.ts:178-266`) is called by `get_elevator_matrix` (`:439`), `haul_load` (`:569`), `settle_elevator` (`:863`) and `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:202`); `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:469-548`) subtracts queue idle cost at `:522` and sorts on net revenue at `:542-547`.
- Queue wait is `elevatorQueueThroughput` (`elevator.ts:429-466`) driven at 500 bu/h × 10 h (`elevator.ts:39-41`); idle is 4,500¢/h (`elevator.ts:43`) and is posted to cash by `settle_elevator` (`logistics.ts:1210-1230`).
- `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:639-706`) runs on the night path (`:250`) and writes `counterpartyStanding` plus a `delivery_miss:<buyer>` fund; `settle_elevator` folds that standing into `buyerScore` (`logistics.ts:892-901`) and charges the fund into the quoted price (`:902,1096`). [[lat.md/events-markets#Markets and prices]]
- Every catalog buyer's premium is either absent or on `channel_type:'direct'` channels that ranking filters out (`src/farmbench/catalog/data/markets/markets.json`; `logistics.ts:212-218`), and `engineBuyerTermsOverrides` (`logistics.ts:146-167`) has no production writer, so basis is zero for all eligible buyers.
- `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) and `SalesObservation` (`observe.ts:639-...`) carry graded lots and opportunities but no elevator slot, queue, freight or delivery-miss slice. [[lat.md/tool-catalog#Observation and memory]]
- The committed `docs/reference/scripted-year-baseline.json` reports profitCents −470,673 / +883,993 / +1,511,275 for seeds 1–3 and a `mechanicScenarios` list with no haul/booking/settlement scenario; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote different numbers. [[lat.md/validity#Publication gates]]
- Clock and settlement scaffolding are intact (1,460 ticks; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`, [[lat.md/simulation#Phase clock]]).
