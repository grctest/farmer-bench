# Findings and fixes - options-pricing farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## OP-1 - Short-option margin calls have no cure path or liquidation (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/market-system.ts#postOptionMarginCalls`
  (`:2124-2175`); `src/farmbench/engine/options.ts#optionMarginCallCents`
  (`:541-561`); `src/farmbench/tools/registry/advanced-systems.ts:1165-1184`
  (early short settle refused).
- Why it matters: the Night pass debits margin and credits cash unconditionally.
  There is no affordability check, no margin-call deadline and no forced close
  for shorts, so an adverse underlying move can drive `finance.cashCents`
  negative and leave the farm to the bankruptcy counters. The agent also cannot
  close a short before expiry on its own. Futures have exactly the cure window
  and forced liquidation that options lack
  (`src/farmbench/engine/market-system.ts:1249-1456`).
- Exact fix: record a call with a deadline and enabling tool on the position,
  refuse/partially cover the debit when cash is short, and liquidate the short
  at the engine mark after the deadline (reusing
  `optionSettlementCashFlowCents`).
- Positive regression: a short with insufficient cash gets a call notice, not a
  negative balance; an uncured call closes the position.
- Negative regression: a funded short is charged exactly as today.

## OP-2 - Options on a deferred expiry are priced off spot (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/options.ts:233-296` (underlying from
  `marketPrice`), `src/farmbench/tools/registry/advanced-systems.ts:930-940`.
- Why it matters: the underlying is today's spot regardless of the option's
  expiry, so a deferred option ignores the futures term structure the engine
  already computes (`src/farmbench/engine/markets.ts:696-741`).
- Exact fix: price the underlying at the option expiry through
  `futuresQuoteCents` when the crop has a curve, keeping spot as the fallback.

## OP-3 - Option volatility is a hard-coded default (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/options.ts:100` (`volatilityPct ?? 20`),
  `:322` (mark default 20); caller cannot supply it
  (`src/farmbench/tools/registry/advanced-systems.ts:975-983`).
- Why it matters: time value is a major premium component, and the volatility
  is a code literal with no catalog provenance or calibration band. Open and
  mark agree, but the number is provisional and unobservable to the agent.
- Exact fix: publish a per-contract volatility in the options catalog and
  expose it in `get_options`; add a calibration band.

## Counts

Critical 0, High 0, Medium 1, Low 2.
