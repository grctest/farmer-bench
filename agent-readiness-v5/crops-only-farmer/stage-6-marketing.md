# Stage 6 — Marketing

## Intent

The agent must sell the correct graded lot, use elevator/contract/limit channels, pay drying/shrink/freight/friction, and receive useful redirects. Design references: `lat.md/marketing-channels#Elevator and freight`, `lat.md/marketing-channels#Forward contracts and collections`, `lat.md/events-markets#Markets and prices`, and `lat.md/enterprise-economics#Chains and sale paths`.

## Surface assessment

| Tool/path | Exposed | Reachable | Functional | Evidence |
|---|---:|---:|---:|---|
| `sell_spot` | Yes | Evening | Direct standard sale: yes | Runtime sold the dried lot by id with grade and friction. |
| `schedule_delivery` | Yes | Yes | Yes | Runtime booked same-day elevator capacity. |
| `get_elevator_slots` | Yes | Yes | Yes | Reports shared farm/NPC bookings. |
| `haul_load` | Yes | Yes | **No** | Completing the order crashes; proposal also charges freight early. |
| `settle_elevator` | Yes | Yes | Source-verified | Requires a lot at elevator; live grade/moisture/dockage path exists. |
| `sign_marketing_contract` | Yes | Yes | Partial | Signs state-valid contracts; settlement bypasses haul/freight. |
| `place_limit_order` | Yes | Yes | **Unsafe/contradictory** | Returns `NOT_SIMULATED`, then fills at Night through raw sale. |
| `sell_product` crop redirect | Partial | Only when livestock domain exists | Partial | Helpful unit-aware redirect in handler, hidden on livestock-free farms. |
| `scheduleHaulBooking` | No | Internal helper | Partial | Called by `sell_spot`, not independently registered. |

## What works

**Runtime-probed.** Direct `sell_spot` sold the dried standard lot by `lotId`, reported grade `US No. 3`, gross/net revenue and 50,069¢ friction. Caller price aliases are rejected. `schedule_delivery` accepted the lot quantity and `haul_load` created an order, but completion failed as described below.

**Source-verified.** `settle_elevator` requires `storageStructureId === 'elevator'`, ignores caller price/basis/premium, applies shrink, drying credit, grade, mixing, inspection, mycotoxin and queue costs, then calls `sellSpotLot` (`src/farmbench/tools/registry/logistics.ts:802`). The live grade table is `GRADE_DISCOUNTS` and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:22`, `:109`), not the legacy `elevator.ts` lookup.

## V5-01 — Critical — haul completion crashes

The scheduler applies `haul_grain` in both `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1007`) and `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1399`). The second settlement throws, followed by an illegal `complete -> failed` transition.

**Runtime-probed.** Public booking → haul → activation → phase advance throws `TypeError: invalid work order transition: complete -> failed`.

**Fix.** Remove one haul completion branch and add a full public-path regression. Until then, `settle_elevator` cannot be reached through legitimate hauling.

## V5-02 — Critical — NEW/post-v4 regression — limit orders fill despite `NOT_SIMULATED`

`place_limit_order` records intent and returns `NOT_SIMULATED` with `fillSimulated:false` (`src/farmbench/tools/registry/markets.ts:233`). However, the Night market pass calls `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:254`). That function selects any bushel lot, compares the raw market quote to the threshold and calls `sellSpotLot` directly (`src/farmbench/engine/market-system.ts:922`). It does not apply lot grade/value, moisture rejection, drying, scale shrink, delivery, freight or sale friction.

**Runtime-probed.** A 2,622 bu lot at 32.6% moisture and `US No. 3` was placed with a 1¢ limit. The tool returned `NOT_SIMULATED`; the next Night sold the entire lot for 1,208,742¢ with only a crop-sales/cash posting. Elevator state remained null.

This also contradicts the W4 test contract at `tests/unit/w4-inputs.test.ts:398`, which checks only that the immediate call does not move cash and therefore misses the Night fill.

**Fix.** Choose one contract. If limit orders are advisory, remove `settleLimitOrdersNight` and keep them notice-only. If functional, make placement return a queued/pending status and route fills through the canonical lot-grade/elevator/freight pipeline. Add a place → Night regression covering wet, low-grade and undelivered lots.

## V5-04 — High — REGRESSED against N-01 — standard spot sale bypasses delivery and the scripted driver does not haul

`deliveryEnforcementEnabled` defaults standard runs to physical delivery (`src/farmbench/engine/market-system.ts:69`). `sell_spot` then locally disables enforcement whenever `hasDeliveryOptIn` is false (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:63`, `:173`). A fresh farm has a truck but no `state.elevator`, so it is treated as having no haul infrastructure.

**Runtime-probed.** `runScriptedFarmYear('1')` called `sell_spot` with `scheduleHaul:true` (`src/farmbench/runner/scripted.ts:721`) but finished with `elevator:null`, no delivery booking and only plant/harvest work orders. Crop sales were direct. The committed hash matched, confirming this is current baseline behavior, not a probe artifact.

**Fix.** Remove the local no-haul opt-out or require an explicit run-level delivery policy. Update the scripted driver to perform `schedule_delivery` → `haul_load` → `activate_work_order` → phase advance → `settle_elevator`, and assert a non-null elevator ticket plus freight/handling postings.

## V5-07 — High — NEW — forward-contract settlement bypasses haul and freight

`settleDueForwardContracts` selects matching inventory at the due delivery slot (`src/farmbench/engine/marketing-contracts.ts:904`) and consumes it with `sellSpotLot` (`:1040`). It never requires buyer/elevator storage and never creates a haul order or freight posting.

**Impact.** A contract can replace physical delivery with an implicit teleport. Contract price may be intended as delivered, but the code and docs do not make that cost visible, so the required freight-inclusive margin cannot be audited.

**Fix.** Require delivered lots or create a real haul work order with freight/handling before contract settlement. Reuse the canonical logistics/settlement path and publish whether contract quotes are delivered or farm-gate.

## V5-09 — Medium — NEW — proposed haul charges freight and cancellation does not refund it

`haul_load` consumes the delivery booking, creates a plain `proposed` order and immediately posts freight (`src/farmbench/tools/registry/logistics.ts:640`, `:658`). The result names `activate_work_order`, but the scheduler ignores `proposed` orders. `cancel_work_order` only changes status and releases bindings (`src/farmbench/tools/registry/scheduler.ts:394`).

**Runtime-probed.** Freight 9,990¢ was charged; order status was `proposed`; the lot remained unmoved; cancellation returned `OK` with no refund.

**Fix.** Bind/queue before charging, or charge on successful haul completion. Add a freight posting keyed by order id and a cancellation refund/reversal policy.

## V5-15 — Medium — NEW — crop redirect is hidden on a livestock-free farm

The handler's unit-aware redirect is useful: bushel lots point to `sell_spot`/`settle_elevator`, other units to `sell_spot`/`sell_direct` (`src/farmbench/tools/registry/market-sale-redirect.ts:20`). But `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts:467`) and is filtered unless livestock exists (`:496`).

**Runtime-probed.** With the starting flock, a crop request returned `VALIDATION_ERROR` plus redirect. With livestock removed, the same request returned `PHASE_NOT_ALLOWED` before the handler and no redirect.

**Fix.** Keep `sell_product` registered and available; dispatch crop products to the redirect before livestock availability gating, or add a crop-aware alias that is always visible.

## Verdict

**Marketing is not end-to-end functional.** Direct spot sale works, but elevator logistics crash, limit and contract paths bypass required costs/delivery, and the crop redirect disappears in the strict livestock-free state.
