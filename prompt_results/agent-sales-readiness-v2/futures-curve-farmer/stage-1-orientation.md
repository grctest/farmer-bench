# Stage 1 — Orientation — futures-curve farmer

**Status: WORKS — the term structure is observable before trade.**

## What works
- `get_futures_curve` (`tools/registry/quotes.ts:147-210`) is registered and read-only; given a crop it returns `spotCents` plus quotes for delivery days `[30,60,90,120,180,270]` (or a caller-supplied `deliveryDays` array), each computed with `futuresQuoteCents` from the live market close. It rejects flower crops via `bushelOnlyCropBlock` and returns `enablingTool:'buy_futures'`. (**source-verified**)
- `get_observation` publishes open futures marks with expiry (`engine/observe-views.ts:693-731`). (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Contracts and futures`, `lat.md/validity.md` (probe for expiry-dependent price). (**source-verified**)

## Broken / missing
- No functional gap in observation. `buy_futures` still defaults `deliveryDay` to the current day, so an agent that omits it gets a spot-ish near contract; the curve tool makes the choice explicit. (**source-verified**)

## Fix
- Optionally require or publish a default deferred `deliveryDay` in `buy_futures` so an unparameterized entry does not silently collapse to spot.

## Evidence
- `tools/registry/quotes.ts#getFuturesCurve` → `engine/markets.ts#futuresQuoteCents`, `#marketPrice`; `tools/registry.ts` registration.
