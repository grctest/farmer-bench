# Stage 5 — Inventory consumption

Persona step: verify downstream quantities are decremented exactly once against a real balance and over-consumption is rejected.

## Source-verified

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (481–506):
- throws `RangeError` for a missing lot, non-positive/non-finite quantity, or `quantity - lot.quantity > 1e-9` (over-consumption),
- when `take >= lot.quantity`, removes the lot from the array entirely (no zero-quantity residue),
- otherwise reduces `quantity` and prorates `valueCents` by `round(valueCents * take / quantity)`.

Live callers (source-verified):
- `value-added-processing.ts:702` (one batch consume),
- `diversified-enterprises.ts:1144` (digestate),
- `forage.ts:474,506` (loss/burn),
- `markets.ts:870` (sale settlement),
- `perennial-blocks.ts:620`,
- `tools/registry/markets-specialty.ts` (sale paths).

## Runtime probe (seed 1)

`get_inventory` returned real positive balances (`L-001 diesel 1000L value 120000`, `L-002 layer-ration 2000 value 76000`, `L-003 straw-bedding 1000 value 12000`). No consumption tool was invoked in this probe, so the decrement/over-consumption behaviour is **source-verified**, not probe-observed.

## What works / what is broken

- **Works**: single pure function is the consumption authority for all sinks; over-consumption fails loudly; value basis follows the lot's booked value.
- **Broken / missing**: `consumeInventoryQuantity` throws rather than returning a typed result code. Callers must pre-check quantities or risk a `HARNESS_ERROR` classification (`tools.md#Dispatcher sessions` → `classifyToolError`). `processValueAddedBatch` pre-checks via capacity/quantity math, but a caller-supplied quantity path (e.g. sale tools) must guard itself.
- **Fix**: keep the throwing helper for internal invariants, but add a `tryConsumeInventoryQuantity` wrapper returning `{ok, code:'INSUFFICIENT_QUANTITY'}` for tool-facing handlers; migrate sale/digestate handlers to it so an over-consumption agent input becomes `VALIDATION_ERROR` rather than a harness fault.
