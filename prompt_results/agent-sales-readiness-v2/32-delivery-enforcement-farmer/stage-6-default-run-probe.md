# Stage 6 — Default-run probe

**Status: attempted, blocked; no runtime result claimed.**

An autonomous fixed-seed probe was attempted with `createRun({seed:'1'})` / `createSession` / `invokeTool` over a Node ESM loader with a `bun:sqlite` shim. It never reached tool dispatch: repeated `EIO` errors on `node_modules` ESM files (`@sinclair/typebox/...`, `ajv/...`) and a full `/tmp` tmpfs prevented module loading. Bun 1.3.14 is not installed in this environment. No live model provider was invoked, and no tool result is inferred from the failed attempt.

Source-verified reasoning for the two runs:

- **Default `--seed 1`:** `configId:'standard'` (`engine/scenario.ts:544`), `state.elevator` absent until a first elevator settlement (`logistics.ts:1868`). `hasDeliveryInfrastructure` therefore returns false (`markets-tool-sell-spot.ts:74-89`), `noHaulInfrastructure` is true, and `enforceDelivery` is forced false at `:224-229`. Expect direct settlement with no booking.
- **Enforcement enabled:** `enforceDelivery:true` makes `noHaulInfrastructure` false and `effectiveDeliveryEnforcement` returns true (`logistics.ts:269-279`); `sell_spot` then returns `DELIVERY_REQUIRED` for an undelivered lot (`:286-304`) or schedules via `scheduleHaulBooking` (`:305-331`).

**Finding (methodological, medium):** no committed reference case compares the two modes. Fix: add paired seed-1 mechanic scenarios (`spot_direct_default` and `spot_delivery_enforced`) to `scripts/generate_noop_golden.ts`/`docs/reference/scripted-year-baseline.json`, asserting the `DELIVERY_REQUIRED` code, booking id, cash delta and standing in each.

Live-caller chain: `sell_spot` (`:224-229`) → `hasDeliveryInfrastructure` (`:74`) and `effectiveDeliveryEnforcement` (`logistics.ts:269`). Source-verified, not runtime-probed.
