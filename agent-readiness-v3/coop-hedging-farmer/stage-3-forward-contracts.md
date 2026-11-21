# Stage 3 — Forward contracts and collections

**Question:** can the agent lock a price, price HTA/basis/min-price, honor or default delivery, collect deferred receivables, survive buyer default, roll/cancel/claim force majeure — with real cash/NAV effects and a stable tick?

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Forward contracts and collections` pins `FORWARD_PREMIUM_BPS`, `forwardOfferPriceCents`, `settleDueCollections`, `BUYER_DEFAULT_HAIRCUT_PCT`, shortfall/min-price pricing, roll/cancel outcomes and default markers. `lat.md/events-markets.md#Contracts and futures` treats forwards as hedges with delivery consequences, and `lat.md/invariants.md#Invariant hub` says the hub enforces forward/deferred status rules. Calibrated fee bands live in `src/farmbench/engine/calibrated-finance.ts:37` (`CONTRACT_FEE_BANDS`).

## What works now (seed 1, probes C, C2, FM, profit)

- `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:795`) validates crop, buyer channel, delivery slot and type, then calls `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:164`). The forward premium is engine-set at 450 bps over spot (`marketing-contracts.ts:33`, `:148`); probe C signed 10 bu corn at 481¢ (spot 460). Caller `price`/`priceCents` are rejected, so price cannot be chosen by the agent.
- **CH-13 FIXED — the whole forward family now survives a tick.** `signForwardContract` stores HTA/basis/min-price with `type: 'forward'` and a separate `pricingVariant` field (`marketing-contracts.ts:368-412`; reader `src/farmbench/engine/markets.ts:64`), so `assertStateInvariants` accepts them (`src/farmbench/engine/state/invariants.ts:1045-1063`). Probe C2 signed `min_price`, `hta` and `basis` and ticked after each: `INV OK` every time. Probe C also confirmed plain `forward`, `hta` and `basis` sign + tick cleanly; the `min_price` line in probe C hit a reflection-phase `PHASE_NOT_ALLOWED` artifact, which probe C2 re-ran in a fresh run with `OK`.
- `price_hta` (`markets.ts:929` → `marketing-contracts.ts:420`) locks the delivery reference: probe C2 flipped the HTA to `htaPriced: true`; it correctly returns `UNKNOWN_CONTRACT` for a plain forward (probe C). Basis requires an integer `basisCentsPerUnit` (`marketing-contracts.ts:291-300`); min-price charges the 150 bps signing fee (`:38`, `:331-362`) and settles at `max(floor, spot)`.
- Plain forward delivery settles to cash with grade/shrink/drying and reputation applied: probe-profit delivered 40 bu at a signed 481¢ contract, booked `settlementCents: 20,000` (500¢/bu after the 1.04 price multiplier at score 90), moved `coop_contract` reputation 90→91, and left `assertStateInvariants` clean.
- Shortfall penalty (15¢/unit × terms multiplier), standing hit, blacklist and `recordDefaultReputation` are live (`marketing-contracts.ts:35`, `:810-817`, `:884-892`). Deferred collections and the 50% buyer-default haircut are live (`marketing-contracts.ts:46`, `:76`, `:49`), with the haircut half re-booked as a delayed collection 30 days later.
- **CH-9 FIXED:** `roll_forward_contract` (`advanced-systems.ts:861`) and `cancel_forward_contract` (`:1000`) call the real calculators (`marketing-contracts.ts:952`, `:999`), post carry fees / net buyback to the ledger and mutate contracts. Probe C rolled a 10-bu forward (fee 40¢, new price 462) and cancelled another (buyback 4,770, net +60) with no throw and invariants clean. `place_limit_order` (`markets.ts:765`) honestly reports `fillSimulated:false`, `cashEffectCents:0`.
- **CH-14 FIXED — force majeure no longer crashes and no longer trusts caller evidence.** `claim_force_majeure` (`advanced-systems.ts:1140`) reads `state.forceMajeure` plus a recorded inspector notice / programsState key (`:1166-1180`), ignores caller booleans (probe C: `CLAIM_DENIED` with `ignoredArgs:['filed','inspectorSignoff','weatherRecord']`), and on a granted claim writes `status:'settled'` with `deliveredQuantity = quantity` (`:1193-1202`), which satisfies `invariants.ts:1121-1125`. Probe FM granted relief from state evidence and ticked cleanly.

## What is broken or missing now

- **CH-18 (NEW, Low): relief books a fictional delivery.** A granted force-majeure claim sets `deliveredQuantity` and `grossDeliveredQuantity` to the full contract quantity with `settlementCents: 0` and no reputation effect (`advanced-systems.ts:1193-1202`). This is the only state-valid shape under the current invariant (`status==='settled' ⇒ deliveredQuantity===quantity`), but any downstream consumer reading `deliveredQuantity` as physical bushels will overstate deliveries, and the relieved obligation produces neither revenue nor a default record.
- Delivery slots are catalog-gated to morning/afternoon (`markets.ts`), so the engine default `evening` is unreachable through the tool (informational).
- `cancel_forward_contract` sets `status:'defaulted'` and charges buyback but does not call `recordDefaultReputation` or blacklist; it is a priced escape, not a free one (informational).
- Futures/limit-order tail risk: `place_limit_order` is honest but still not a hedge execution path (CH-9 residual).

## Exact fixes

1. **CH-18:** add a dedicated contract status (e.g. `relieved`) accepted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:1088-1135`) and write that status from `claim_force_majeure`, or record a zero-value relief ledger entry and an explicit `FORCE_MAJEURE_RELIEF` reputation note so the books distinguish excused non-delivery from performed delivery.
2. Keep the `pricingVariant` seam (`marketing-contracts.ts:368-412`); its whole-family regression (sign each type, `price_hta`, `end_phase`, `assertStateInvariants`) should stay in CI.
3. Keep the state-derived force-majeure evidence and caller-boolean ignore list (`advanced-systems.ts:1163-1180`); add a regression asserting a granted claim plus a successful `end_phase`.
4. Update `lat.md/marketing-channels.md#Forward contracts and collections` to state that HTA/basis/min-price are persisted as `type:'forward'` with a `pricingVariant`, which is why they satisfy the invariant gate.
