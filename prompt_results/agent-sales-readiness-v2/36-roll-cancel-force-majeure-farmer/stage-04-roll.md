# Stage 4 - Roll

**Question:** does `roll_forward_contract` change contract state and pay the published roll fee?

**Answer:** yes, the fee and the delivery-date state change are real. The re-pricing has two defects.

## What works (source-verified)

- `roll_forward_contract` is registered (`src/farmbench/tools/registry/advanced-systems.ts:1307-1468`), phase `*`, and validates the contract is open, the spot quote exists, there is remaining quantity and the delivery day is 1..365 (`:1316-1352`, `:1410-1421`).
- It computes `contractRollOutcome` (`:1363-1377`), refuses if cash cannot cover the fee (`:1380-1390`), posts `marketing` debit / `cash` credit (`:1391-1408`), and writes the new price, delivery day and year (`:1426-1443`).
- A priced HTA is never re-locked: the new price is the old locked price (`:1357-1362`), covered by `tests/unit/engine/enh-slice-09.test.ts:340-400` (read, not run).
- The reported spread is explicitly unrealized (`spreadSettled: false`, `:1450-1454`).

## What is broken or missing for an agent

### R36-01 - Rolling a min-price contract overwrites its floor with the spot price

At signing, a `min_price` contract stores the clamped floor in `priceCentsPerUnit` (`src/farmbench/engine/marketing-contracts.ts:565-591`) and settlement pays `max(priceCentsPerUnit, deliverySpot)` (`:1131-1132`). The roll sets `rollPriceCents = spotPriceCents` for every non-priced-HTA variant (`advanced-systems.ts:1360-1362`) and writes it as `priceCentsPerUnit` (`:1426-1431`). The floor guarantee is therefore replaced by the current spot - lower if the market has fallen. The tool's `structuredPayoffCents` is computed from the **old** floor (`:1457-1464`), so the reported payoff and the stored contract disagree.

**Why it matters:** the agent paid the min-price premium for a floor and loses it by rolling, while the result claims the old floor's payoff.

**Fix:** keep the floor field separate from the roll price, or skip re-pricing for `min_price` (and `basis`, whose stored price is ignored at settlement) exactly as the priced-HTA case is skipped. Return the stored price in `structuredPayoffCents`.

### R36-02 - The roll re-prices at spot, not at the delivery-day quote

The description says "at the engine delivery-day quote" (`advanced-systems.ts:1314-1315`), but the new price is the current spot (`:1334`, `:1360-1362`); no term-structure helper (`futuresQuoteCents`) is used. Rolling a plain forward therefore resets its 4.5% forward premium to spot unless the market happens to have risen.

**Fix:** price the new delivery with the same term-structure quote settlement uses, or document the roll as a spot reset.

### R36-03 - A roll can move delivery earlier

The tool says "roll ... to a later delivery" but only validates that the day is 1..365 (`advanced-systems.ts:1410-1421`); it accepts the current day or an earlier one. An agent can roll a contract forward in time but also backward, forcing earlier settlement.

**Fix:** require `deliveryYearIndex/day` to be strictly after the current delivery date.

## Evidence

- Source symbols: `roll_forward_contract`, `contractRollOutcome`, `structuredMarketingPayoffCents`.
- Live-caller chain: dispatcher -> `roll_forward_contract` (`advanced-systems.ts:1307`) -> `contractRollOutcome` (`:1365`) -> ledger post (`:1391`) -> contract write (`:1426-1443`).
- No dispatcher probe was run.
