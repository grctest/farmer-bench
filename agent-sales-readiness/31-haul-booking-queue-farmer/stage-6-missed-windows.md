# Stage 6 — Missed windows

`applyDeliveryWindowMisses` genuinely fires on the night path, removes expired bookings, lowers `counterpartyStanding`, emits a `DELIVERY_WINDOW_MISSED` notice and stores missed bushels as an 8¢/bu cash penalty owed to that buyer. The penalty is conditional: it only reaches cash if the agent later settles a sale to the same buyer, which clears the marker. [[lat.md/events-markets#Markets and prices]]

## What works

- `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:568-635`) is called on the night path at `:187` of `createMarketSystem`, which is wired into the canonical system order via `src/farmbench/engine/systems.ts:181` and [[lat.md/simulation#Tick ordering]]. It selects `kind:'delivery'` items whose `dueDay` is strictly past (`deliveryWindowMissed`, `src/farmbench/engine/elevator.ts:98-109`), so it is a real scheduled nightly effect, not a helper that no system calls.
- For each miss it computes `daysLate` (`elevator.ts:112-123`), lowers `standing[buyer]` via `deliveryWindowStandingDelta` (`:599-601`), adds a deterministic notice id `NOTICE-DELIVERY-MISSED-<year>-<day>-<id>` (`:602-609`), removes the booking (`:611,620`), and adds the missed bushels to `funds[deliveryMissKey(buyer)]` (`:612-624`, key at `:549-551`). Idempotent: re-running with no bookings returns state unchanged.
- `deliveryMissPenaltyCents` (`:554-561`) prices the stored bushels at `DELIVERY_MISS_PENALTY_CENTS_PER_BU = 8` (`:546`). `settle_elevator` passes this into `settledLotPriceCents` (`src/farmbench/tools/registry/logistics.ts:628-631,762,972`), which reduces the per-unit price by `penalty/quantity` (`src/farmbench/engine/market-sale-paths.ts:123-135`), and then clears the marker (`:943-945`). So a missed window does have a real, bounded cash consequence on the next sale to that buyer.
- Tests pin the behavior: `tests/unit/engine/physical-delivery-hauling.test.ts:238-263` shows 100 bu missed → standing 70→63, notice present, booking removed, and the same result through `createMarketSystem().run` on the night path.

## What is broken or missing for an AI agent

- **Cash effect is deferred and conditional.** The miss does not debit cash at the moment of the miss; it only stores bushels in `programsState.funds`. If the agent never sells to that buyer again, the 8¢/bu penalty never posts (F-06). The agent can observe the marker only indirectly through a later sale's `deliveryMissPenaltyCents` field, not from a dedicated read.
- The standing change is written to `counterpartyStanding`, which the elevator settlement price does not consult (Stage 7, F-04). So "missed windows hitting standing" is real but does not change this persona's elevator buyer terms.
- `applyDeliveryWindowMisses` removes the expired booking but does not emit a `get_observation` alert; the only signal is a raw notice in `state.notices`, which `buildObservation` does surface generically via `notices` (`src/farmbench/engine/observe.ts:477`) but not as a labelled delivery deadline/alert with an enabling tool. [[lat.md/tools#Observations]]
- `deliveryEnforcementEnabled` is false on default runs (Stage 5), so `sell_spot` skips its own missed-window standing branch (`src/farmbench/tools/registry/markets.ts:616-649`) for the shipped season; only manually booked `delivery` items can miss.

## How to fix

- Post the miss penalty to cash/receivables at the night on which the window expires (or create an explicit receivable), instead of relying on a future same-buyer sale to collect it; keep the funds marker as the audit trail.
- Add a `deliveryMissedAlerts()` source to `buildObservation` with `enablingTool:'schedule_delivery'` so a missed window is an actionable observation, not just a notice.
- Honor a delivery-enabled flag in the reference driver so missed windows can occur in a seeded 365-day run, and add a seeded counterfactual asserting lower NAV after a deliberate miss.

## Evidence

- Source: `market-system.ts:54-81,546-635,185-188`; `elevator.ts:98-123`; `market-sale-paths.ts:123-135`; `logistics.ts:628-631,762,943-945,972`; `systems.ts:181`; `observe.ts:477`; `markets.ts:616-649`; `tests/unit/engine/physical-delivery-hauling.test.ts:238-263`.
- Reference cross-check: `tests/unit/engine/physical-delivery-hauling.test.ts:255-263` runs `createMarketSystem().run` on the night path and confirms standing 63 and empty schedule. A fixed-seed dispatcher probe ran successfully this session for the book/haul/settle chain; the miss path is verified from source plus this committed test (probe EIO caveat F-12). No live model provider was used.
