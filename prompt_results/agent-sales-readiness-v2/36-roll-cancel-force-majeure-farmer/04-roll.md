# 04 — Roll

**Question:** does `roll_forward_contract` change contract state and pay the published roll fee?

## Verdict

**Yes, once the call reaches the handler — but the published provider schema makes the natural call unreachable.**

## Source path

`roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1472`) loads the contract by `contractId`, reads the engine spot quote (`marketPrice(market, marketCrop(contract.cropId))`), and calls `contractRollOutcome` (`marketing-contracts.ts:1620`). It posts the fee to the ledger (marketing debit / cash credit) and rewrites `priceCentsPerUnit`, `deliveryDay` and `deliveryYearIndex` on the contract. The new price is never caller-supplied: it is the engine spot (or the preserved locked price for a priced HTA/min-price/basis contract).

## Runtime evidence (seed 1, day 120)

| Attempt | Result |
|---|---|
| `{contractId, deliveryDay: 240}` | **`VALIDATION_ERROR`** — "must have required property 'positionId'" / "'position'", must match a schema in `anyOf` (`### 3a`) |
| `{contractId, positionId: contractId, deliveryDay: 240}` | `OK` — `feeCents: 400`, `publishedFeeCentsPerUnit: 4`, contract price 517 → 495, deliveryDay 210 → 240, cash **-400** (`### 3b`) |
| `{contractId, positionId, deliveryDay: 250, feeCentsPerUnit: 3}` | `OK` — fee 300, cash **-300** (caller chose the band minimum) (`### 3c`) |

The fee leaves cash, the contract is mutated, and the spread is reported as unrealized until delivery (`spreadSettled: false`). The rolled contract then settled at its new price and day (season end shows `FWD-0-120-0001` at `priceCentsPerUnit: 495`, `deliveryDay: 250`, status `defaulted` after the short delivery) (`### 7`).

## What is broken or missing for an AI agent

1. **The provider schema requires the wrong argument (blocking).** `REQUIRED_TOOL_ARGS.roll_forward_contract` is `[['positionId','position']]` at `src/farmbench/tools/registry.ts:592` (a copy of `settle_option`'s group), while the handler reads `contractId` (`advanced-systems.ts:1480`). `CROSS_CUTTING_HANDLER_ARG_KEYS.roll_forward_contract` (`src/farmbench/tools/input-schema-fallbacks.ts:146`) also advertises `['positionId','position','side']` and not `contractId`. The result is the `VALIDATION_ERROR` in `### 3a`; the only working call adds a dummy `positionId` that the handler ignores.
2. **The roll fee is caller-discountable within the band.** `feeCentsPerUnit: 3` is accepted and charges 3 c/bu instead of the published 4 c/bu midpoint (`### 3c`); see finding F-04.
3. **Rolling is not visible in the observation.** After the roll the contract is only readable through `get_contract_terms`; `get_observation` still carries no open-contract slice (see [01-orientation.md](01-orientation.md)).
4. **A past `deliveryDay` silently rolls into next year.** `deliveryDay < state.clock.day` becomes `yearIndex + 1` (`advanced-systems.ts:1581-1587`), so a typo moves the contract a whole year with no confirmation in the response beyond the returned `deliveryYearIndex`.

## How to fix

- **Change the required-arg group:** in `src/farmbench/tools/registry.ts:592`, replace `roll_forward_contract: [['positionId', 'position']]` with `roll_forward_contract: [['contractId', 'contract_id']]`, and update `CROSS_CUTTING_HANDLER_ARG_KEYS.roll_forward_contract` (`input-schema-fallbacks.ts:146`) to `['contractId','contract_id','deliveryDay','feeCentsPerUnit']`.
- **Remove the caller fee override** (or document it as a per-bushel band) so the published midpoint is always charged.
- **Surface open contracts in observation** (see [01-orientation.md](01-orientation.md)).

## Evidence classes

- `runtime-probed`: `### 3a`, `### 3b`, `### 3c`, `### 7`.
- `source-verified`: `advanced-systems.ts:1472/1480/1530/1556/1591`, `marketing-contracts.ts:1620/1637`, `registry.ts:592`, `input-schema-fallbacks.ts:146`.
- `documented`: `lat.md/marketing-channels.md#Forward contracts and collections`.
