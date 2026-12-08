# Findings and fixes — elevator buyer ranking

Severity scale per audit brief. No Critical/High findings in this lens. All findings are source-verified; no runtime probe was run.

## F33-1 (Medium, reachability corrected) — `settle_elevator` does not default to the top-ranked buyer

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/logistics.ts:1504-1539` (`settle_elevator`).
- **Detail:** `rankHaulDestinations` is computed, but `dest` is `requestedDest || lot.buyerId || lot.storageStructureId || 'elevator'`. If the lot carries no `buyerId` and the caller omits `dest`, the top-ranked offer is never selected, and because `dest` is not in `ranked`, `destinationRealizedPriceCents` receives `[]` and returns zero premium/basis.
- **Why it matters:** the persona's "top-ranked buyer receives the grain and pays" step silently fails unless the agent passes `dest` or used the haul path. An AI agent can believe it optimized the destination while settlement pays the flat quote.
- **Re-verified (reachability corrected):** `dest` resolution is at `logistics.ts:1504-1511` and the `ranked.some(...) ? ranked : []` gate at `logistics.ts:1534-1539` (source-verified). However, `settle_elevator` only accepts lots whose `storageStructureId` is `elevator` (`logistics.ts:1463-1500`), and the only normal-play producer of such lots is the haul completion, which always stamps `buyerId: effectData.dest` (`crop-haul.ts:651`). The stated "no `buyerId`" scenario is therefore latent in normal play (it exists in scripted/validity fixtures, `runner/scripted.ts:1050`, `validity/engine-exploits.ts:155`). The reachable variant is that a previously ranked `dest` is absent from `ranked` at settlement - e.g. other same-day bookings fill the receiving band, or a direct channel loses certification/capacity - in which case the premium/basis is still silently zeroed by `1534-1539`.
- **Exact fix:** default `dest` to `ranked[0]?.buyerId ?? lot.storageStructureId ?? 'elevator'`, and echo `rankingBypassed` when an explicit dest is not ranked.
- **Improved fix:** the original fix drops `lot.buyerId` and would override the buyer the agent deliberately chose at haul time. Use `requestedDest || lot.buyerId || ranked[0]?.buyerId || lot.storageStructureId || 'elevator'` instead, and add `rankingBypassed: true` plus the ranked id to the settle payload when the resolved `dest` is absent from `ranked`. Regression: (a) hauled lot with `buyerId = processor` settles at processor terms even when another buyer ranks first; (b) lot moved straight to elevator storage with no `buyerId` settles at `ranked[0]` and pays its premium; (c) an explicit unranked `dest` still pays zero premium but reports `rankingBypassed`.
- **Positive regression:** seed 42, two buyers with different premiums, lot without `buyerId`, no `dest` -> settlement `dest` equals `ranked[0].buyerId` and `premiumCentsPerBu` is non-zero.
- **Negative regression:** explicit `dest` equal to a non-ranked buyer -> `rankingBypassed: true`, premium/basis zero, cash equals the raw quote ticket.

## F33-2 (Medium, scope corrected) — Ranking queue model diverges from settlement queue model

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:494-527` (rank) vs `logistics.ts:570` (`unifiedReceivingQueue`).
- **Detail:** ranking adds `occupancyShare = competitorBu / (1 + distance/18)` per buyer; settlement adds the full `competitorQueueBuForDay` for the chosen destination.
- **Re-verified (scope corrected):** the divergence is broader than stated. Settlement also consumes the offered load before pricing the queue: `unifiedElevatorQueueBu` returns `max(0, farmBooked + npcBooked - consumedBu)` (`elevator.ts:1386-1395`, called at `logistics.ts:570-580`), while ranking prices `buyer.queuedBu` without subtracting the load (`elevator.ts:656-661`). So rank and settlement differ by (a) per-buyer distance-scaled share vs full shared NPC backlog and (b) no load consumption vs load consumption (source-verified).
- **Why it matters:** the offer the agent ranks on can understate the queue idle cost it later pays, so the net-revenue ordering is not the realized ordering.
- **Exact fix:** have both call sites use `unifiedReceivingQueue` (or pass the same per-destination occupancy figure into `rankHaulDestinations`).
- **Positive regression:** rival slot occupies 5,000 bu; ranked queue wait for the chosen buyer equals the `queueWaitHours` reported by settlement.
- **Negative regression:** zero rival occupancy -> both models report identical queue wait.

## F33-3 (Medium) — Competitor occupancy never affects basis or price

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:498-517`; `competitor-arena.ts:117-147`.
- **Detail:** occupancy only enters `queuedBu`. Basis comes from `buyerTermsOverrides`/standing, premium from catalog `price_premium_pct`.
- **Why it matters:** the prompt's "competitor occupancy may not touch the queue or price" is only half true: it touches the queue, never the price. A busy buyer still quotes the same basis.
- **Re-verified:** `occupancyShare` enters only `queuedBu` (`logistics.ts:494-497`, `521-527`); basis/premium come from `channelTerms` (`logistics.ts:508-517`), which is `engineBuyerTermsOverrides` + `deriveBuyerTerms` + caller `overrides` (`logistics.ts:462-466`). No utilization is passed to either term source (source-verified).
- **Exact fix:** derive a bounded basis/price pressure term from slot utilization in `deriveBuyerTerms`.
- **Improved fix:** `deriveBuyerTerms` has no utilization input, so the original fix is not implementable as written. Compute the pressure where occupancy is known (`rankHaulDestinations`) and add it as an explicit, capped field on `ElevatorBuyerTerms` (e.g. `occupancyBasisCentsPerBu`), so the matrix can display it separately from standing basis. Do not fold it into `engineBuyerTermsOverrides`: that persisted map is shared by all outlets and would silently reprice settlement everywhere (collision with the price-authority cluster in `_synthesis/02-cross-report-conflicts.md` §5). Regression: a 100%-full slot quotes a lower basis than an empty one, and an empty slot keeps the current basis byte-identical.
- **Positive regression:** a rival filling 100% of a slot lowers that buyer's quoted basis versus an empty slot.
- **Negative regression:** empty slots leave basis byte-identical to today.

## F33-4 (Low) — Stale references in the prompt/design vocabulary

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:442`, `799-801`.
- **Detail:** `rankHaulDestinations` is an engine helper, not a tool, and `preview_haul_destinations` is an action of `get_elevator_matrix`, not a tool name.
- **Re-verified:** `rankHaulDestinations` is a plain exported function (`logistics.ts:442`); `get_elevator_matrix` is the tool name at `logistics.ts:799` with `action: 'preview_haul_destinations'` at `logistics.ts:801` (source-verified). The original cited line 799 (the name) rather than 801 (the action).
- **Exact fix:** update the docs to name the helper and the owning tool.
- **Positive regression:** doc grep finds the owning tool.
- **Negative regression:** n/a (documentation only).

## New findings (enhancement pass)

## NEW-01 (Medium) — Booking a delivery removes that buyer from the ranking, so the default haul path dead-ends

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:486-487` (capacity filter), `153-167` (`remainingReceivingBu`), `539-555` (`bookedDeliveryBu`), `1028-1037` (`haul_load` default destination), `1310-1343` (`schedule_delivery` booking check).
- **Detail:** `haul_load` requires a same-day delivery booking (`logistics.ts:1044-1055`), so the natural sequence is `schedule_delivery` then `haul_load`. But `schedule_delivery` adds the booking to `state.scheduled` (`logistics.ts:1344-1360`), `remainingReceivingBu` subtracts that same booking (`logistics.ts:158-167`), and `rankHaulDestinations` filters out any channel whose remaining capacity is below the load (`logistics.ts:486-487`). With a 5,000 bu elevator band and a 3,000 bu load, booking 3,000 bu leaves 2,000 bu remaining, so the just-booked buyer disappears from `ranked`; `haul_load` without `dest` then picks the next buyer, finds no booking there, and returns `SLOT_REQUIRED`.
- **Why it matters:** a required step of the workflow invalidates the ranking that the next step depends on. The agent has to know to pass the destination explicitly, and `get_elevator_matrix` stops showing the buyer it just reserved.
- **Exact fix:** in `rankHaulDestinations`, treat the farm's own same-day booking as capacity the load will consume, e.g. filter on `remainingReceivingBu(state, channel.id, catalog) + bookedDeliveryBu(state, channel.id, state.clock.day, state.clock.yearIndex) >= quantityBu - 1e-9`. Alternatively, have `haul_load` resolve `dest` from the delivery booking that covers `bushels` before falling back to `ranked[0]`. Keep the existing booking check at `logistics.ts:1044`.
- **Positive regression:** seed 42, book 3,000 bu at the top-ranked 5,000 bu buyer, then `haul_load` 3,000 bu without `dest` -> `dest` is the booked buyer and the queue cost uses the booked queue.
- **Negative regression:** no booking -> `SLOT_REQUIRED` unchanged; a booking at a different buyer is not counted as capacity for the chosen one.

## NEW-02 (Low) — `DELIVERY_DEFERRED` reports the storage structure as `dest`, not the buyer used for the queue

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:1567` (`queueDest`), `1568-1573` (queue computed for `dest`), `1577-1589` (deferred payload).
- **Detail:** the receiving queue is computed for `dest` (the buyer), but the deferred payload returns `dest: queueDest`, where `queueDest = lot.storageStructureId ?? 'elevator'`. A hauled lot always has `storageStructureId: 'elevator'` (`crop-haul.ts:585`) while its `buyerId` is the actual buyer, so a deferred settlement at `processor` reports `dest: 'elevator'`.
- **Why it matters:** the refusal names a different destination from the one whose queue deferred the load, which misleads the agent's retry choice.
- **Exact fix:** return `dest` (the resolved buyer) in the deferred payload and keep the storage structure in a separate `storageStructureId` field.
- **Positive regression:** deferred load at a non-elevator buyer -> payload `dest` equals the buyer whose queue was priced.
- **Negative regression:** a lot settled at `elevator` -> payload unchanged.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| F33-1 | Corrected (reachability: no-buyerId lot is latent; rank exclusion at settlement is the reachable path); fix needs improvement (would override `lot.buyerId`) | Medium | `logistics.ts:1463-1511`, `1534-1539`; `crop-haul.ts:651` |
| F33-2 | Corrected (incomplete scope: settlement also consumes the load) | Medium | `elevator.ts:1386-1395`, `logistics.ts:570-580` |
| F33-3 | Confirmed; fix not implementable as written | Medium | `logistics.ts:462-466`, `494-527` |
| F33-4 | Confirmed (line 799 -> 799-801) | Low | `logistics.ts:442`, `799-801` |
| NEW-01 | New | Medium | `logistics.ts:486-487`, `1028-1037`, `1310-1360` |
| NEW-02 | New | Low | `logistics.ts:1567-1589`, `crop-haul.ts:585` |

Counts: 2 confirmed, 2 corrected, 0 invalidated, 2 new. All claims source-verified; runtime not re-probed.
