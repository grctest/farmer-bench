# Stage 3 — Forward contracts and collections

**Question:** can the agent lock a price, price HTA/basis/min-price, honor or default delivery, collect deferred receivables, survive buyer default, roll/cancel/claim force majeure — with real cash/NAV effects and a stable tick?

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Forward contracts and collections` pins `FORWARD_PREMIUM_BPS`, `forwardOfferPriceCents`, `settleDueCollections`, `BUYER_DEFAULT_HAIRCUT_PCT`, shortfall/min-price pricing, roll/cancel outcomes and default markers. `lat.md/events-markets.md#Contracts and futures` treats forwards as hedges with delivery consequences, and `lat.md/invariants.md#Invariant hub` says the hub enforces forward/deferred contract status rules. Calibrated fee bands live in `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` (`:37`).

## What works now

- `sign_marketing_contract` validates crop catalog, buyer channel, delivery slot and type, then calls `signForwardContract`; the forward premium is 450 bps over live spot (`src/farmbench/engine/marketing-contracts.ts:32`, `:147-160`, `:163-408`). P3 signed 40 bu of corn with `coop_contract` at 481¢ (spot 460 × 1.045).
- Plain `forward` contracts deliver and settle to cash with grade/shrink/drying applied (`marketing-contracts.ts:642-923`; `market-system.ts:183`). P3 delivered 40 bu on day 2 and booked `settlementCents: 20,000` with a balanced ledger.
- `price_hta` locks the delivery reference on an `hta` contract (`marketing-contracts.ts:414-465`); it correctly returns `UNKNOWN_CONTRACT` for a plain forward (P3). Unpriced HTA floats to delivery-day spot, basis adds its spread, min-price takes `max(floor, spot)` and charges the 150 bps fee at signing (`:330-362`, `:663-670`, `:37`).
- Shortfall penalty, standing hit, blacklist and `recordDefaultReputation` are live (`marketing-contracts.ts:799-889`) with the 15¢/unit adder (`:34`, `:810-817`). Deferred collections and the 50% buyer-default haircut are live, with the haircut half re-booked as a delayed collection 30 days later (`:45`, `:490-641`, `:75-123`).
- **FIXED since v1 (CH-9 partial):** `roll_forward_contract` and `cancel_forward_contract` are real tools that mutate `state.market.contracts`, post carry fees / net buyback gains to the ledger and file notices (`src/farmbench/tools/registry/advanced-systems.ts:834-971`, `:973-1111`); P3 rolled a 10-bu forward (fee 40¢, new price 460) and cancelled another (buyback 4,750¢, net +60¢) with no throw.
- **FIXED since v1:** `place_limit_order` now explicitly reports `fillSimulated:false` and `cashEffectCents:0` with an honest "fills are NOT simulated" description (`src/farmbench/tools/registry/markets.ts:757-775`); it is no longer a misleading dead end (P3).
- **FIXED since v1 (CH-7):** forward settlement applies state-backed reputation price and terms multipliers and records sale reputation (`marketing-contracts.ts:674-678`, `:813`, `:890-892`); see stage 6.

## What is broken or missing now

### CH-13 — NEW Critical: HTA/basis/min-price contracts crash the next tick

`sign_marketing_contract` accepts `type: 'forward' | 'deferred_pay' | 'hta' | 'basis' | 'min_price'` (`src/farmbench/tools/registry/markets.ts:850-868`; `marketing-contracts.ts:186`), but `assertStateInvariants` declares **only** `forward` and `deferred_pay` valid: for any other type the `deferredTermsInvalid` branch is true because of `!['forward'].includes(contractType)` (`src/farmbench/engine/state/invariants.ts:1045-1063`). The invariant runs at every tick (`src/farmbench/engine/tick.ts#runTick`; `lat.md/simulation.md#Tick ordering`), so the first `end_phase` after signing throws:

```
TypeError: forward contract FWD-0-1-0001 is invalid
  at assertMarket (state/invariants.ts:1136) -> runTick -> endPhase
```

P3/P8 verified this for `hta`, `basis` and `min_price` while plain `forward` passes. This makes the persona's headline HTA strategy unplayable: the contract signs successfully, then the phase close kills the run. It also means `price_hta` can never be used in a live season.

### CH-14 — NEW Critical: force-majeure claim writes an invalid contract and trusts caller evidence

`claim_force_majeure` grants relief from caller-supplied booleans (`filed`, `inspectorSignoff`, `weatherRecord` at `advanced-systems.ts:1139-1143`) and sets `status:'settled'`, `shortfallQuantity:0`, `settlementCents:0` but leaves `deliveredQuantity:0` (`advanced-systems.ts:1151-1156`). The invariant requires `status==='settled' ⇒ deliveredQuantity === quantity` (`state/invariants.ts:1121-1125`), so the next tick throws the same `forward contract ... is invalid` error (P8). Two defects: a crash, and a caller-trusted escape from delivery obligations with no state evidence check (the same anti-exploit discipline used by `settle_option`, stage 4, is absent).

### Other constraints (informational, not defects)

- Delivery slots are catalog-gated to morning/afternoon (`markets.ts:828-849`), so the engine default `evening` (`marketing-contracts.ts:255`) is unreachable through the tool.
- The forward premium is engine-set from live spot, not caller-supplied; `sign_marketing_contract` rejects `price`/`priceCents` (`markets.ts:857-867`), so the agent must read the market first.
- `cancel_forward_contract` sets `status:'defaulted'` but does not record default reputation or blacklist; the buyback cost is charged, so this is a priced escape, not a free one.

## Exact fixes

1. **CH-13:** extend `src/farmbench/engine/state/invariants.ts:1045-1063` so non-deferred validation accepts the full forward family (`forward`, `hta`, `basis`, `min_price`) with their respective terms (e.g. require integer `basisCentsPerUnit` for `basis`, `floorPriceCentsPerUnit` for `min_price`, and forbid `paymentYearIndex`/`paymentDay`/`receivableCents` except on `deferred_pay`). Add an `invokeTool` regression that signs each type and calls `end_phase` without throwing.
2. **CH-14:** in `claim_force_majeure`, write a state-valid outcome — e.g. `status:'settled'` with `deliveredQuantity = contract.quantity` and `settlementCents = 0`, or introduce a dedicated non-delivery status accepted by the invariant. Derive `inspectorSignoff`/`weatherRecord` from recorded state (an inspector notice or active weather event) instead of trusting caller booleans, and ignore/report caller overrides like `settle_option` does.
3. Keep roll/cancel and honest `place_limit_order` reporting; add regressions that assert `assertStateInvariants` after roll/cancel/force-majeure rather than only checking the `OK` envelope.
4. Update `lat.md/marketing-channels.md#Forward contracts and collections` once HTA/basis/min-price and force-majeure survive a tick; today the doc describes behavior that the invariant gate rejects.
