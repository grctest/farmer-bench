# Stage 7 - Decision effect

Verdict: **works** for the advice path: a fresher, tighter signal can change a sale or a work order.

## What the stage promises

The fresher, tighter reading should change a work order or a settled outcome.

## What the code does

- Price signal -> `sell_spot`: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:697`
  applies `adviceSalePriceMultiplier` (`src/farmbench/engine/market-advice.ts:526-536`),
  capped at `ADVICE_SALE_PRICE_CAP_BPS` = 100 (68). The cap is server-owned
  (412, 737-740).
- Basis/HTA signals -> contract rails: `adviceBasisLockDecision`
  (`src/farmbench/tools/registry/markets.ts:540`) and `adviceHtaDecision`
  (`src/farmbench/engine/marketing-contracts.ts:775`), via
  `adviceContractDecision` (market-advice.ts:590-669).
- Weather signals -> work-order gate: staged reads are stored in
  `weatherSignalRequests` (info-advice.ts:665-680, 714-721) and consumed by the
  work-order registry (`src/farmbench/tools/registry-work-orders.ts:609,
  1181-1183` publishes `adviceSignal`).
- Scouting observations feed the agent's own decisions; strip trials change the
  published trial error.

## What works

- The subscription changes the signal's value, its due day and its error band,
  and those are the inputs to real settlement paths; no caller-supplied value
  can replace them.
- A stale or unknown signal ref is refused (`adviceSaleDecision`,
  market-advice.ts:488-511).

## Notes

- The decision effect is indirect (better estimate -> bounded adjustment), which
  is the documented design: only price can move a sale, and only within 100 bps.
- Subscriptions do not cover the veterinarian source, so herd advice gets no
  subscription fidelity; that is catalog coverage, not a bug.

Runtime: **not re-probed**.
