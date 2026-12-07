# Stage 4 - Delivery slots

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **dead/missing at settlement** (slot is validated at signing only; F62-1).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Slot validated at signing | must be in the programme's published slots | `src/farmbench/tools/registry/markets-specialty.ts:425` | source-verified |
| Slot persisted on the contract | `deliverySlot: rawSlot` | `src/farmbench/tools/registry/markets-specialty.ts:498` | source-verified |
| Due day persisted | `deliveryDay`, `deliveryYearIndex` | `src/farmbench/tools/registry/markets-specialty.ts:504` | source-verified |
| Delivery booking created | scheduled `SPEC-DELIVERY-${contract.id}` | `src/farmbench/tools/registry/markets-specialty.ts:518` | source-verified |
| Booking carries no quantity | `amountCents: null`, no `quantity` | `src/farmbench/tools/registry/markets-specialty.ts:527` | source-verified |
| Miss detector requires quantity | `(item.quantity ?? 0) > 1e-9` | `src/farmbench/engine/market-system.ts:896` | source-verified |
| Settlement never reads due day | settlement computes shortfall only from `committedQuantity` | `src/farmbench/tools/registry/markets-specialty.ts:1390` | source-verified |
| Cleanup prefix mismatch | removes `SPEC-DELIV-`, booking is `SPEC-DELIVERY-` | `src/farmbench/tools/registry/markets-specialty.ts:1845` | source-verified |
| Pricing variant exists on forward contracts | `contractPricingType` | `src/farmbench/engine/markets.ts:180` | source-verified |

## Trace

At signing a slot is range-checked and must be one of `morning`/`afternoon`, the due day is stored, and a scheduled delivery item is appended. At settlement the tool consumes a slot reservation only if the caller passes `buyer` and `deliverySlot` again; otherwise it is a walk-in. The contract's stored slot and due day are never consulted. The scheduled item has no quantity, so the nightly miss detector ignores it, and the cleanup string does not match its id, so it is never removed.

## What works

The slot is a real published vocabulary and an arbitrary slot is rejected at signing.

## What is broken

The booked slot has no settlement or standing effect, and the delivery booking leaks (F62-1).

## Fix

At settlement, require the contract's `deliverySlot` and compare `state.clock` against `deliveryDay/deliveryYearIndex`; apply a late/missed penalty (or forfeit the premium) when outside the window, and remove the scheduled item by exact id. Regression: a delivery one day late pays less than an on-time delivery of the same bunch count; a full-quantity delivery on the due day pays the full premium.
