# Findings and fixes - 32 delivery enforcement farmer

Severity-ranked, source-verified findings. **No runtime probe was run in this batch.** See [verification.md](verification.md).

Counts: **1 High, 5 Medium, 3 Low, 0 Critical.**

---

## High

### H32-01 - `sell_spot` uses a weaker private flag than `deliveryEnforcementEnabled`; `scheduleHaul` is silently dropped

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `deliveryEnforcementEnabled` returns true for `configId === 'standard'` (`src/farmbench/engine/market-system.ts:282`), and the starting state is `standard` with no elevator (`src/farmbench/engine/scenario.ts:764`). `sell_spot` instead reads the private `hasDeliveryInfrastructure` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:85-105`, `:288-290`), which lacks that rule, and forces `enforceDelivery = false` (`:291-293`). The `scheduleHaul` read is inside the skipped branch (`:343-346`) and is not echoed in `ignoredArgs` (`:108-121`, `:853-858`).
- **Why it matters:** the default `--seed 1` run settles grain sales directly and never evaluates `DELIVERY_REQUIRED`, ranking or queue, while the engine and docs say standard runs are delivery-required. `scheduleHaul: true` appears accepted but does nothing. The checked-in tests only cover runs with an injected `elevator` seam (`tests/unit/sales-tails-delivery.test.ts:31-45`, `tests/unit/engine/physical-delivery-hauling.test.ts:62-68`).
- **Exact fix:** use `effectiveDeliveryEnforcement(state, input.enforceDelivery)` as the only gate (or add the `standard` rule to `hasDeliveryInfrastructure` and document the no-infrastructure exception); echo `scheduleHaul` in `ignoredArgs` whenever it did not take effect.
- **Positive regression:** a fresh standard run with a lot and `scheduleHaul: true` creates a booking or returns `DELIVERY_REQUIRED` with an enabling tool, and never settles direct.
- **Negative regression:** `enforceDelivery: false` still cannot disable enforcement once infrastructure exists.

---

## Medium

### M32-01 - `settle_elevator` is not the only settlement path for a delivered lot

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `sell_spot` treats a lot in `elevator` storage as delivered (`markets-tool-sell-spot.ts:338-341`) and sells it directly (`:750-779`); `tests/unit/engine/physical-delivery-hauling.test.ts:83-104` expects `OK` and cash. `settle_elevator` alone runs the receiving inspection reveal, bin-mixing grade step, persisted receipt and ticket reconciliation (`logistics.ts:1679-1750`, `:1443-1473`, `:1988-2015`).
- **Why it matters:** an agent can avoid the ticket-only downgrades and evidence by selling the delivered lot through `sell_spot`, and the same lot can produce two different settlement records.
- **Exact fix:** route delivered-lot spot sales through the elevator ticket, share the reveal/mixing/receipt helpers, or document the two paths and their economics explicitly.
- **Positive regression:** one delivered lot has one settlement authority and one receipt.
- **Negative regression:** the direct lot sale still works for non-elevator channels.

### M32-02 - The `scheduleHaul` haul charges no freight

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `scheduleHaulBooking` (`logistics.ts:608-796`) creates/activates the haul work order and booking but posts no freight; freight is posted only in the `haul_load` handler (`logistics.ts:1238-1254`). `sell_spot` calls it at `markets-tool-sell-spot.ts:361-368` and contains no freight reference; `applyHaulWorkOrder` posts only handling (`crop-haul.ts:563-572`).
- **Why it matters:** the enforced sale path can move grain for free while `haul_load` charges 185 c/km per load.
- **Exact fix:** post the same `freightCostCents` in `scheduleHaulBooking` or route the booking through the haul handler's posting.
- **Positive regression:** the same load costs the same freight from either entry tool.
- **Negative regression:** no freight posts twice for one order.

### M32-03 - `DELIVERY_REQUIRED` has no structured enabling tool

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** the refusal data is `{ crop, lotId, quantity, destination, reason }` (`markets-tool-sell-spot.ts:351-358`); other logistics refusals carry `enablingTool`/`nextTool` (e.g. `logistics.ts:1085-1095`, `:1516-1540`).
- **Why it matters:** the persona expects the rejection to name the logistics tool; the agent must parse prose.
- **Exact fix:** add `enablingTool: 'schedule_delivery'`, `nextTool: 'haul_load'` and the delivery slots/day.
- **Positive regression:** the refusal carries the structured fields.
- **Negative regression:** state stays unchanged.

### M32-04 - Enforcement is not observable before acting

- **Evidence class:** source-verified (scan plus live-caller chain).
- **Evidence:** no reference to `deliveryEnforcement`, `enforceDelivery` or `deliveryRequired` in `observe*.ts`/`observe-views*.ts`; the flag is only echoed in `haul_load`/`settle_elevator`/`sell_spot` results (`logistics.ts:1274-1277`, `:2057-2060`; `markets-tool-sell-spot.ts:945`).
- **Why it matters:** the agent cannot tell a delivery-required run from a direct one before committing a sale.
- **Exact fix:** add an enforcement/slot readout to the sales or elevator observation slice and a read tool.
- **Positive regression:** observation reports enforced true/false and its source for both run shapes.
- **Negative regression:** observation stays read-only.

### M32-05 - Standing is recorded under several keys and scores

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** miss key `rankedBuyerId ?? productId ?? 'elevator'` (`market-system.ts:1049`, `:1073`); sale key = destination (`logistics.ts:1945`); final quote key = `COUNTERPARTY.elevator` (`markets.ts:852-875`, `:1013-1025`); matrix basis uses raw delivery standing (`logistics.ts:362-391`); price uses blended standing (`buyer-standing.ts:104-155`) plus a second terms multiplier (`logistics.ts:1808-1811`).
- **Why it matters:** a cross-run standing comparison depends on the key/score chosen, and a miss on one key may be invisible on another.
- **Exact fix:** one standing key and one score per buyer across miss, ranking, quote, block, record and negotiation.
- **Positive regression:** one miss changes exactly the standing the next quote reads.
- **Negative regression:** blacklisted buyers are still refused before pricing.

---

## Low

### L32-06 - The `scheduleHaul` booking bypasses receiving hours

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `sell_spot` passes `allowOutOfHours = true` (`markets-tool-sell-spot.ts:361-368`; `logistics.ts:615`), while `schedule_delivery` refuses `OUT_OF_HOURS` (`logistics.ts:1317-1333`) and `spot_elevator` receives morning/afternoon (`src/farmbench/catalog/data/markets/markets.json`).
- **Why it matters:** an evening sale can book a same-day delivery after the window closed, exposing the agent to a miss.
- **Exact fix:** apply the same receiving-hours gate on both entry points or document the exemption.
- **Positive regression:** an out-of-hours booking is refused identically from both tools.
- **Negative regression:** in-hours bookings still succeed.

### L32-07 - `sell_spot`'s missed-window standing branch is dead

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `dueDay`/`dueYearIndex` are set to the current clock immediately before `deliveryWindowMissed` (`markets-tool-sell-spot.ts:852-867`), so `daysLate` is always 0 and the standing branch (`:875-901`) never runs.
- **Why it matters:** the per-sale late penalty is unreachable; only the Night pass prices misses.
- **Exact fix:** read the booking's due day or the persisted miss marker, or delete the branch.
- **Positive regression:** selling against a past-due booking lowers standing once.
- **Negative regression:** an on-time sale leaves standing unchanged.

### L32-08 - No two-run or 365-day evidence

- **Evidence class:** source-verified (checked-in artifact plus script source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` (seed 1, 365 days) asserts no enforced-versus-direct comparison; its spot sales pass `scheduleHaul` in a run with no opening elevator (`src/farmbench/runner/scripted.ts:829-834`). Unit tests inject an `elevator` seam (`tests/unit/sales-tails-delivery.test.ts:31-45`).
- **Why it matters:** the seam's outcome change is not regression-protected.
- **Exact fix:** add a same-seed two-run reference scenario recording cash, receivables, NAV and standing deltas.
- **Positive regression:** the artifact shows the enforced run refusing direct settlement and the default run settling direct.
- **Negative regression:** existing reference scenarios stay unchanged.
