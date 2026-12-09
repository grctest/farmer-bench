# Findings and fixes — weather-livestock-sale-logistics farmer

Severity-ranked. Each finding names the exact file/symbol and the fix.
Enhanced in place: original IDs and text kept; corrections annotated.

## Summary

| Severity | Original | Enhanced |
| --- | --- | --- |
| Critical | 0 | 0 |
| High | 0 | 0 |
| Medium | 2 | 2 |
| Low | 3 | 4 |

## Medium

### M1 — Miss penalty shrinks a receivable without posting a loss

- **Where:** `src/farmbench/engine/livestock.ts` (Night reschedule writes `amountCents: reducedAmount`); `src/farmbench/engine/market-system.ts#settleProcessingItems` (credits `receivables` by the reduced amount).
- **Problem:** At sale, `sellLivestockProduct` debits `receivables` by the full `revenueCents`. After a miss, only `reducedAmount` is ever collected. The difference remains as an unexplained receivable balance and no loss/expense entry is posted, so the ledger overstates receivables and P&L does not reflect the weather discount.
- **Fix:** When reducing the item, post a balanced write-off for the penalty: debit a loss account (e.g. `livestock_sales` or a dedicated `pickup_delay_loss`) and credit `receivables` by `amount - reducedAmount`, on the miss notice's clock. Alternatively, decrement the receivable at the same time the item amount is reduced, keyed to `item.id` so a retry is idempotent. Add a unit test asserting `receivables` returns to zero after settlement of a missed item.
- Re-verified: `registry-livestock-sales.ts:1343-1348` (receivables debit at full revenue); `livestock.ts:702-724` (amount reduced, no ledger entry); `market-system.ts:1022-1052` (settles reduced amount) (source-verified).

### M2 — `CAPACITY` pickup misses are arbitrary, and no pre-emptive reschedule exists

- **Where:** `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` (no capacity input); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` / `manage_livestock action:processor_queue` (no reschedule action).
- **Problem:** A non-weather, non-welfare miss is labelled `CAPACITY` even though no processor capacity is consulted, so the agent cannot manage queue to avoid it. Separately, an agent cannot move an already-booked pickup before a forecast heat/rain event; it can only choose `pickupDay` at sale time or eat the miss.
- **Fix:** Pass `processorCapacityForState(state)` / `processorBookedHead` into `processorPickupOutcome` and only allow a `CAPACITY` reason when the day is over capacity. Add a `manage_livestock action:reschedule_pickup` (or a `manage_predation`-style tool) that re-dates a `processing` item before its due day, priced by an admin fee, so dodging a forecast is a real, bounded decision.
- Re-verified: `livestock-health.ts:399-465` (no capacity input; `CAPACITY` is the residual label at `:450-456`); `registry-livestock-depth.ts:97-137` (`processor_queue` is read-only); `livestock-processing.ts:146,193` (`processorCapacityForState`, `processorBookedHead`) (source-verified).
- **Improved fix:** also gate at booking time - `sellLivestockProduct` books the pickup without calling `processorCapacityGate` (the gate is used only by the queue/delivery tools, `registry-livestock-depth.ts:105`), so a sale can schedule an already-over-capacity slot. Regression: an over-capacity day rejects or re-dates the booking with the enabling tool named; an under-capacity day is unchanged.

## Low

### L1 — Pickup-risk readout is an oracle, not a forecast

- **Where:** `src/farmbench/tools/registry/foundation.ts` (`processorPickupRisk` IIFE uses `weatherForStateRead` for the due day).
- **Problem:** The risk band reveals actual due-day weather, removing planning under uncertainty.
- **Fix:** Derive the band from `forecastWeather` / `forecastWeatherWithConfidence` at the current day (with its p10/p90 bands), and keep the actual-weather computation only for the Night outcome. Label the readout `forecastBasis: true`.
- Re-verified: `foundation.ts:298-321` (the variable named `forecast` is `weatherForStateRead`, i.e. actual weather) (source-verified).

### L2 — Discount schedule is not published before a sale

- **Where:** `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` (`penaltyPct`); channel terms readout absent.
- **Problem:** The agent cannot compute expected net proceeds before choosing a pickup day.
- **Fix:** Publish the penalty schedule (base 10%, +weather severity up to 10%, welfare 15%) in the processor channel readout or `processorPickupDue`, so risk band → expected penalty is visible.
- Re-verified: `livestock-health.ts:460-461`; no penalty schedule in the registry readouts (`foundation.ts`, `markets.ts`), only the post-miss notice (`livestock.ts:717`) (source-verified).

### [INVALIDATED] L3 — `channel` argument is ignored for non-honey products

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`saleChannel` derivation).
- **Problem:** Passing `channel: 'processor'` for meat without `schedulePickup: true` books no pickup.
- **Fix:** Treat `channel === 'processor'` as implying `schedulePickup` for all livestock products (as it already does for honey), or reject the inconsistent combination with a `VALIDATION_ERROR` naming `schedulePickup`.
- **Invalidated:** no longer true. `schedulePickup = input['schedulePickup'] === true || channel === 'processor'` (`registry-livestock-sales.ts:468-470`) already applies to every product, and `saleChannel` becomes `'processor'` whenever `schedulePickup` (`:523-528`). The honey-only block at `:483-522` only validates honey channel names. Already fixed in current source.

## New findings (enhancement pass)

### NEW-01 (Low) — Pickup-risk readout fails open

- **Where:** `src/farmbench/tools/registry/foundation.ts:298-321`.
- **Problem:** the `try { ... } catch { return 'low'; }` turns any weather-resolution failure into a `low` risk band, indistinguishable from genuinely safe weather. An agent scheduling a pickup on a broken read sees green.
- **Fix:** return `'unknown'` with a `reason` and an enabling tool on failure, and keep `'low'` only for a real low-severity forecast.
- **Positive regression:** an injected resolver error yields `unknown`, not `low`.
- **Negative regression:** a calm due day still yields `low`.

### NEW-02 (Low) — Weather delay produces only a flat payment penalty, no carcass weight/grade dock

- **Where:** `src/farmbench/engine/livestock-health.ts:460-461` (`penaltyPct`), `src/farmbench/engine/livestock.ts:702-724` (amount cut only).
- **Problem:** the delay discount is a flat percentage of the receivable. No carcass shrink, grade drop or weight dock is derived from `weatherSeverity` or the number of misses, even though the processor grade helpers exist. The agent cannot improve the outcome by protecting animals during a delay, only by avoiding the miss.
- **Fix:** derive a weight/grade dock from `weatherSeverity` (and the reschedule count) and feed it into the processing settlement, or document explicitly that the model is a flat payment cut.
- **Positive regression:** a forced heat miss yields a lower grade/weight than a mild miss.
- **Negative regression:** a clean pickup settles exactly as today.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| M1 | Confirmed |
| M2 | Confirmed (improved fix) |
| L1 | Confirmed |
| L2 | Confirmed |
| L3 | Invalidated (already fixed) |
| NEW-01 | New (Low) |
| NEW-02 | New (Low) |

Totals: confirmed 4, corrected 0, invalidated 1, new 2.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| M1 | Medium | OPEN | A miss rewrites `amountCents` to the reduced value (`livestock.ts:702-724`) with no loss posting; settlement then credits receivables only by that reduced amount (`market-system.ts:1022-1052`), leaving the difference unexplained. |
| M2 | Medium | OPEN | `processorPickupOutcome` (`livestock-health.ts:399-465`) takes no capacity input and labels the residual miss `CAPACITY` (`:450-456`); `processor_queue` is read-only and no reschedule action exists (`tools/livestock/registry-livestock.ts:300`). |
| L1 | Low | OPEN | `processorPickupRisk` reads actual due-day weather through `weatherForStateRead` (`foundation.ts:327-346`) and names it `forecast`, so it is an oracle. |
| L2 | Low | OPEN | Only the post-miss notice publishes the penalty (`livestock.ts:717`); no pre-sale discount schedule appears in the processor or channel readouts (`foundation.ts`, `markets.ts`). |
| L3 | Low | BY-DESIGN registry-livestock-sales.ts:503-504,517-528 | `schedulePickup` is `input.schedulePickup === true || channel === 'processor'` for every product; the honey block only validates honey channel names. Already fixed in source. |
| NEW-01 | Low | OPEN | The pickup-risk `try/catch` returns `'low'` on any resolver failure (`foundation.ts:347-349`), indistinguishable from genuinely calm weather. |
| NEW-02 | Low | OPEN | Delay settlement only cuts `amountCents` by `penaltyPct` (`livestock.ts:702-724`); no carcass weight or grade dock derives from `weatherSeverity` even though processing grade helpers exist (`livestock-processing.ts`). |
<!-- closure-pass:end -->
