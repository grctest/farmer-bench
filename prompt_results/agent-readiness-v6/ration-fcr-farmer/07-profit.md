# Stage 7 - Profit and repeatability

Persona reconciles a full feeding season and a second cycle. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed** in this batch, so the economic result is *not established by a run*; the channels below are source-verified.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| Feed purchase | `order_input` posts inventory/cash (input market) | cash out, inventory in |
| Feeding | inventory lot value removed and credited to `feedReserveValueCents` (herd asset) | value transferred |
| Mixer operation | fuel + wear posted (`inputs.ts:1017-1038`) | cash out |
| Treatment/vet/water | `veterinary`/`utilities`/`professional_fees` to cash | cash out |
| Product/animal sale | gate then cash or receivable; herd value removed | cash in |
| Mortality / condition loss | herd head and `valueCents` fall; no posting | NAV loss |
| Growth | `avgWeightKg`, condition and product units raise herd value | NAV gain |
| Waste | sorting waste reduces credited reserve; bunk crowding lowers gain | NAV loss |

## Source arithmetic

- Reserves are value-conserving: feeding debits lots by their own value and credits the same value (times hazard value factor) to the herd reserve. No mint on the transfer itself.
- Sorting waste is `sortingWastePct(grain share)` of the fed kg; at high grain inclusion the herd receives less than the lot lost, which is a real efficiency loss.
- Bunk crowding discounts gain by `bunk.intakeDiscount` and yield by half that; the discount is only applied when the persisted bunk cm/head is inadequate.
- The acidosis window is 0.6 health/day for up to 7 days after an abrupt switch; a declared 7-day transition waives it for free (RF-08).
- Feed is only useful up to daily need; excess stays as reserve value (not lost), so overfeeding is storage, not waste.

## Repeatability

- Feed calls repeat every day/phase; identical calls in one round are idempotent at the dispatcher; lots are real and consumed once per accepted call.
- Ration cards persist across ticks and years; change stamps are absolute-day based.
- Guard paths: `WATER_EMPTY`, `FEED_HOLD`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` (`RATION_INCOMPLETE`, `FEED_HAZARD_REFUSED`), `INSUFFICIENT_FUNDS` all fail without partial mutation.
- A second feeding cycle works: reserves refill, condition drifts, mortality settles. The mixer wagon wears and needs service, so the second cycle is not free.

## Ruleset split: `standard` vs `realism_v1`

The ration, feed, water, growth and hazard paths read no ruleset flag in the files reviewed. The `realism_v1`-weighted differences this persona touches indirectly are machinery upkeep/debt (`machinery-system.ts:446-449`) and the odometer, not feed conversion.

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** No fixed-seed 365-day run was executed; the persona's FCR edge is live mechanically but its profitability is unmeasured.
