# 05 — Inventory consumption

## Question

Is the downstream quantity decremented exactly once against a real balance, and is
over-consumption refused?

## Contract

`consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`, line 1036)
finds the lot, rejects missing lots, non-positive/non-finite quantities and over-draws
(`quantity > lot.quantity + 1e-9`), pro-rates `valueCents` (and `weanedPremiumCents`) on
a partial draw, and removes the lot entirely at full consumption.

Live callers (all `src/farmbench`):

- `src/farmbench/engine/value-added-processing.ts:1149` (`processValueAddedBatch`)
- `src/farmbench/engine/diversified-enterprises.ts:1874` (`applyDigestate`)
- `src/farmbench/engine/markets.ts:1074` (elevator settlement)
- `src/farmbench/engine/flower-enterprise.ts:746`
- `src/farmbench/engine/forage.ts:844, 898`
- `src/farmbench/engine/perennial-blocks.ts:1215, 1299`
- `src/farmbench/tools/registry/markets-specialty.ts:1289, 1710, 1746`
- and all other sale paths that decrement lots.

## Evidence (`--seed 1`)

Probe: `probes/probe-05-inventory-consumption.seed1.ts` →
`probes/probe-05-inventory-consumption.seed1.json`.

1. Helper on a 100 kg / 20,000 c lot:
   - consume 30 → quantity 70, value 14,000 c (pro-rata);
   - consume all 70 → lot removed (0 lots remaining).
2. Refusals:
   - over-draw (`70.0000001` against 70) → `RangeError: settlement quantity ... exceeds
     lot ... quantity 70`;
   - zero and negative → `RangeError: settlement quantity must be finite and positive`;
   - unknown lot → `RangeError: inventory lot does not exist`.
3. Public sale path (`sell_direct`, `direct_csa`, raw corn 100 kg):
   - sale 10 kg → `OK`, revenue 5,110 c; lot becomes exactly 90 kg / 18,000 c; cash moved
     by 4,660 c (revenue minus labour/fees), two ledger postings; no double decrement.
   - sale the remaining 90 kg → `OK`; lot removed; no zero-quantity lot.
   - further sale → `NO_SUCH_LOT`.

## What works

- Decrement happens exactly once per call; the balance is the persisted inventory lot.
- Full consumption removes the lot; no zero-quantity ghost remains.
- Value (and weaned premium) pro-rates correctly on partial draws.
- Over-consumption, zero, negative and unknown lots all fail closed.

## What is broken / missing for an AI agent

- **Boundary failure wrapping:** the helper throws `RangeError` on over-draw; public
  tool callers must catch and map it to a registered code. The public paths probed here
  do map cleanly (`INSUFFICIENT_INVENTORY`/`NO_SUCH_LOT`). Source inspection shows
  `markets-specialty.ts` wraps the call in a try/catch; no leak was observed.
- No defect in this stage.

## Verdict

**Works.**

