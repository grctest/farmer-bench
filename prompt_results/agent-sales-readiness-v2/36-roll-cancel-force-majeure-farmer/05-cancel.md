# 05 — Cancel

**Question:** does `cancel_forward_contract` apply a spot buyback price and cancellation penalty?

## Verdict

**Yes — the buyback is engine-derived, floored at the contract price, and the published cancellation fee is posted to cash.**

## Source path

`cancel_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1825`) loads the contract, reads the engine spot (`marketPrice`), and calls `contractCancelOutcome` (`marketing-contracts.ts:1686`). That helper computes:

- `buybackPriceCentsPerUnit = max(contractPrice, spot + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT)` (`marketing-contracts.ts:1729-1732`), so cancelling can never monetise the forward premium;
- `publishedFeeCents = round(htaShortfallCancellationFeeCentsPerBu() × quantity)` (12.5 c/bu midpoint);
- `netCents = contracted − buyback − fee`.

The handler posts the spread and the fee as separate balanced ledger postings (`advanced-systems.ts:1893-1943`) and rewrites the contract to `status: 'cancelled'` with every settlement field zero via `cancelledForwardTerms` (`advanced-systems.ts:1945`).

## Runtime evidence (seed 1, day 120, spot 495 c/bu)

| Field | Value |
|---|---|
| Contract price | 517 c/bu |
| Spot | 495 c/bu |
| Buyback price used | `max(517, 495+15) = 517` c/bu → `buybackCents: 51700` |
| `feeCents` | 1250 (12.5 c/bu × 100 bu) |
| `netCents` | −1250 |
| Cash delta | **−1250** (`### 4`) |
| Contract status | `cancelled`, `deliveredQuantity: 0`, `shortfallQuantity: 0` (`### 4`, `### 7`) |

The buyback used the live engine spot rather than any caller value; the contract price floor prevents a premium forward from paying cash on cancel. A caller `cancelFeeCents: 10` was treated as out-of-band and ignored, so the published 1,250 was still charged (`### 4b`).

## What is broken or missing for an AI agent

1. **The cancellation fee override is a total, not a rate, and silently ignored when `cancelFeeCents` looks per-bushel.** See finding F-04 and [03-fee-bands.md](03-fee-bands.md).
2. **The positive-spread branch is dead.** Because the buyback is floored at the contract price (`marketing-contracts.ts:1729`), `spreadCents = netCents + feeCents = contracted − buyback ≤ 0`, so the `spreadCents > 0` ledger branch (`advanced-systems.ts:1884-1896`) can never run. Harmless today, but it implies an impossible payout path.
3. **Cancelled contracts leave no visible contract read in the observation.** The agent has to call `get_contract_terms` to confirm the status; `get_observation` does not list contracts (see [01-orientation.md](01-orientation.md)).

## How to fix

- Remove or document the `cancelFeeCents` override (prefer engine-only published fee).
- Simplify/remove the unreachable positive-spread ledger branch, or assert `spreadCents <= 0`.
- Add the cancelled contract status to the observation slice so the outcome is visible from a single read.

## Evidence classes

- `runtime-probed`: `### 4`, `### 4b`, `### 7`.
- `source-verified`: `advanced-systems.ts:1825/1864/1893/1927/1945`, `marketing-contracts.ts:1686/1712/1729`.
- `documented`: `lat.md/marketing-channels.md#Forward contracts and collections` ("the cancel buyback is floored at the contract price so cancelling can never monetise the forward premium").
