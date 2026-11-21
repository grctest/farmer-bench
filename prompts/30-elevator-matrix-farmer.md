# Prompt: The elevator-matrix farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a harvest-delivery optimizer** whose edge is the elevator matrix — ranking haul destinations, booking slots, and managing grade and moisture dockage to maximise delivered price. The purpose is to find out whether this narrower grain-logistics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — Elevator and freight (scale tickets, drying, freight, queue, moisture dockage).
- `lat.md/crop-operations.md` — Hauling and storage (bin prep, spoilage, wet holding), Quality grading.
- `lat.md/events-markets.md` — Markets and prices (spot settlement against graded lots).
- `lat.md/community-welfare.md` — Counterparty reputation (price/terms effects per buyer).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — markets/logistics tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an elevator-matrix operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this delivery-optimised farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hauls graded lots to the best-ranked elevator, books delivery slots, manages queue wait and freight cost, and accepts or avoids moisture disposition and defect findings. It does not forward-contract, hedge, process, or direct-market — the elevator matrix is the whole edge, and unlike contract marketers it sells spot into the best cash bid net of haul.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — graded lot inventory, `get_profit_levers`; does the agent see moisture, grade, buyer alternatives, and queue state?
2. **Destination ranking** — haul distance, freight pricing, handling fees, and rank-ordered buyers.
3. **Slot booking** — booking delivery slots, daily throughput caps, queue wait hours and their cost.
4. **Settlement** — settlement tickets, grade-discount math on the live path, moisture disposition for wet grain, inspection defect reveals.
5. **Reputation** — counterparty price/terms multipliers moving with sale behaviour and defaults.
6. **Missed windows** — delivery-window misses and their penalties.
7. **Profit** — does a fixed-seed 365-day year reward smart elevator choice and punish bad delivery through net price, or is the destination cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/elevator.ts#` (`ScaleTicket`, `TRUCK_PAYLOAD_SHORT_TONS`, `PROVISIONAL_FREIGHT_CENTS_PER_KM`, `buildSettlementTicket`, `elevatorSettlementCents`, `elevatorMoistureDisposition`, `inspectionDefectReveal`, `elevatorQueueThroughput`, `elevatorQueueWaitHours`, `selectElevatorBuyer`, `elevatorBuyerAlternatives`).
- `src/farmbench/engine/market-sale-paths.ts#` (`qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents`, `GRADE_DISCOUNTS`), `src/farmbench/engine/markets.ts#` (`sellSpot`, `sellSpotLot`), `src/farmbench/engine/market-system.ts#` (`applyDeliveryWindowMisses`).
- `src/farmbench/tools/registry/logistics.ts#` (`ELEVATOR_DAILY_BU_CAP`, `ELEVATOR_HANDLING_CENTS_PER_BU`, `haulDistanceKm`, `rankHaulDestinations`, `scheduleHaulBooking`), `src/farmbench/tools/registry/markets.ts#` (`sell_spot`, `settle_elevator`).
- `src/farmbench/engine/reputation.ts#` (`reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordSaleReputation`, `recordDefaultReputation`, `reputationBand`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do ranked destinations, queue waits, and dockage previews surface with enabling tools before the truck rolls?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit forward contracts, hedging, processing, or direct channels except where a delivery decision directly changes them. The lens is whether elevator choice is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/elevator-matrix-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
