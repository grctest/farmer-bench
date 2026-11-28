# Stage 6 — Default-run probe

Design intent: compare a plain `--seed 1` run with an enforcement-enabled run.

**Status: no dispatcher probe executed; source inference only. (source-verified)**

No dispatcher run was executed here (it would write run artifacts outside the assigned folders), and no live model provider was invoked. No runtime cash delta is claimed.

Source-verified reasoning for the two runs:

- **Default `--seed 1`:** `configId:'standard'` (`engine/scenario.ts:544`), `state.elevator` absent until a first elevator settlement (`logistics.ts:1868`). `hasDeliveryInfrastructure` therefore returns false (`markets-tool-sell-spot.ts:74-89`), `noHaulInfrastructure` is true, and `enforceDelivery` is forced false at `:224-229`. Expect direct settlement with no booking.
- **Enforcement enabled:** `enforceDelivery:true` makes `noHaulInfrastructure` false and `effectiveDeliveryEnforcement` returns true (`logistics.ts:273-279`); `sell_spot` then returns `DELIVERY_REQUIRED` for an undelivered lot (`:286-304`) or schedules via `scheduleHaulBooking` (`:305-331`).

**Finding (medium, source-verified):** no committed reference case compares the two modes (stage 7). Fix: add paired seed-1 mechanic scenarios (`spot_direct_default`, `spot_delivery_enforced`) asserting the `DELIVERY_REQUIRED` code, booking id, cash delta and standing in each.

Live chain: `sell_spot` (`:224-229`) → `hasDeliveryInfrastructure` (`:74`) / `effectiveDeliveryEnforcement` (`logistics.ts:273`).
