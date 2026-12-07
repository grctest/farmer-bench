# Findings and fixes — weather-livestock-sale-logistics farmer

Severity-ranked. Each finding names the exact file/symbol and the fix.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Medium

### M1 — Miss penalty shrinks a receivable without posting a loss

- **Where:** `src/farmbench/engine/livestock.ts` (Night reschedule writes `amountCents: reducedAmount`); `src/farmbench/engine/market-system.ts#settleProcessingItems` (credits `receivables` by the reduced amount).
- **Problem:** At sale, `sellLivestockProduct` debits `receivables` by the full `revenueCents`. After a miss, only `reducedAmount` is ever collected. The difference remains as an unexplained receivable balance and no loss/expense entry is posted, so the ledger overstates receivables and P&L does not reflect the weather discount.
- **Fix:** When reducing the item, post a balanced write-off for the penalty: debit a loss account (e.g. `livestock_sales` or a dedicated `pickup_delay_loss`) and credit `receivables` by `amount - reducedAmount`, on the miss notice's clock. Alternatively, decrement the receivable at the same time the item amount is reduced, keyed to `item.id` so a retry is idempotent. Add a unit test asserting `receivables` returns to zero after settlement of a missed item.

### M2 — `CAPACITY` pickup misses are arbitrary, and no pre-emptive reschedule exists

- **Where:** `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` (no capacity input); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` / `manage_livestock action:processor_queue` (no reschedule action).
- **Problem:** A non-weather, non-welfare miss is labelled `CAPACITY` even though no processor capacity is consulted, so the agent cannot manage queue to avoid it. Separately, an agent cannot move an already-booked pickup before a forecast heat/rain event; it can only choose `pickupDay` at sale time or eat the miss.
- **Fix:** Pass `processorCapacityForState(state)` / `processorBookedHead` into `processorPickupOutcome` and only allow a `CAPACITY` reason when the day is over capacity. Add a `manage_livestock action:reschedule_pickup` (or a `manage_predation`-style tool) that re-dates a `processing` item before its due day, priced by an admin fee, so dodging a forecast is a real, bounded decision.

## Low

### L1 — Pickup-risk readout is an oracle, not a forecast

- **Where:** `src/farmbench/tools/registry/foundation.ts` (`processorPickupRisk` IIFE uses `weatherForStateRead` for the due day).
- **Problem:** The risk band reveals actual due-day weather, removing planning under uncertainty.
- **Fix:** Derive the band from `forecastWeather` / `forecastWeatherWithConfidence` at the current day (with its p10/p90 bands), and keep the actual-weather computation only for the Night outcome. Label the readout `forecastBasis: true`.

### L2 — Discount schedule is not published before a sale

- **Where:** `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` (`penaltyPct`); channel terms readout absent.
- **Problem:** The agent cannot compute expected net proceeds before choosing a pickup day.
- **Fix:** Publish the penalty schedule (base 10%, +weather severity up to 10%, welfare 15%) in the processor channel readout or `processorPickupDue`, so risk band → expected penalty is visible.

### L3 — `channel` argument is ignored for non-honey products

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`saleChannel` derivation).
- **Problem:** Passing `channel: 'processor'` for meat without `schedulePickup: true` books no pickup.
- **Fix:** Treat `channel === 'processor'` as implying `schedulePickup` for all livestock products (as it already does for honey), or reject the inconsistent combination with a `VALIDATION_ERROR` naming `schedulePickup`.
