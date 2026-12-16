# Margin and flip

## What the design promises

- `lat.md/design-decisions.md#Gameability resistance`: `MARGIN_RULE_MAX_PROFIT_CENTS` is zero; flip and spread bots must hold the same zero margin; `EXPLOIT_BOT_IDS` covers flip and spread bots.
- `lat.md/engine-support.md#Commerce and friction`: `roundTripNetCents` is never positive because the spread plus both-way fees and slippage are charged; machine flips start underwater after dealer margin and sales tax.

## What the code does (source-verified)

- `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS = 0`; `roundTripFlipBot`, `machineFlipBot` and `spreadScalpBot` mark `marginHeld = profit <= 0`.
- `src/farmbench/engine/transaction-friction.ts#roundTripNetCents` = sell notional - buy notional - both fees - both slippages. It does not itself clamp to zero: positivity depends on the caller passing a normal market (`sellBid <= buyAsk`). `bidAskSpreadCents` clamps at 0, so the spread-scalp bot cannot profit from an inverted quote either.
- `machinePurchaseCents` adds dealer margin and sales tax; `appraisalResaleCents` subtracts wear (hours/5000, capped 0.6), aging (0.05/year, capped 0.4) and the resale haircut; `machineFlipNetCents` is resale minus purchase and is negative for any realistic flip.
- At the tool layer, spot sales pay `SPOT_SALE_FEE_BPS` (20) and `SPOT_SALE_SLIPPAGE_BPS` (5) friction (`transaction-friction.ts`), charged in addition to the engine settlement.

## Verdict

PASS. A same-window flip cannot produce a positive net under the published market, fee and haircut terms. `roundTripNetCents`' "never positive" is a property of its inputs, not a clamp - worth stating if it is ever called with caller-supplied bid/ask.
