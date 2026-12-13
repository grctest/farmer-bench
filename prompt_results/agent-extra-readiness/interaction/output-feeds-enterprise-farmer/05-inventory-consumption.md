# Stage 5 - Inventory consumption

Prompt stage 5: trace `consumeInventoryQuantity`; is the downstream quantity
decremented exactly once against a real balance?

## What works

`consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts:885-925`)
is the shared decrement authority and has eleven live callers:

| Caller | Location |
|---|---|
| Value-added processing | `engine/value-added-processing.ts:879` |
| Digestate application | `engine/diversified-enterprises.ts:1565` |
| Flower disposal | `engine/flower-enterprise.ts:716` |
| Forage loss/burn | `engine/forage.ts:728`, `760` |
| Spot sale settlement | `engine/markets.ts:1052` |
| Perennial block harvest/disposal | `engine/perennial-blocks.ts:1226`, `1310` |
| Specialty sale outlets | `tools/registry/markets-specialty.ts:1195`, `1565`, `1614` |

It does exactly what the prompt asks:

- Unknown lot -> throws (`891-894`); no silent mint.
- Non-finite or non-positive quantity -> throws (`895-898`); callers cap first
  and map the throw to a coded envelope.
- Over-consumption beyond the lot balance (with a 1e-9 tolerance) -> throws
  (`899-904`); it never clamps an over-draw to a sale.
- Full consumption -> the lot is filtered out of inventory (`906-908`), so no
  zero-quantity residue remains.
- Partial consumption -> quantity reduced, value and weaned premium pro-rated
  and floored at zero (`909-925`).

Because every caller reads the *current* state and the engine is immutable
(each tool returns a new state), the same units cannot be consumed twice in one
committed state: a second call sees the reduced or removed lot.

## What is broken or missing

- **No unit contract.** The helper takes a bare number and has no idea which
  unit the lot is denominated in (`885-889`). A caller that passes kilograms to
  a bunch-denominated lot would consume the wrong count silently. All in-tree
  callers convert first (for example `value-added-processing.ts:860-878`), so
  this is a hardening gap rather than a live defect.
- **No reservation check.** Crop-share reservations and liens are enforced by
  callers (`postharvest.ts:472-483`, `markets.ts` lien guard), not here. A new
  caller could bypass them by using the helper directly; the tool wrappers are
  the only thing keeping that honest.
- The throw-based API means a dispatcher-level `HARNESS_ERROR` if a future
  caller forgets to cap; the doc comment says so, but the type does not.

## Fix

- Accept an optional expected unit (or a typed quantity) and throw on a
  mismatch: `consumeInventoryQuantity(inventory, lotId, quantity, { unit? })`.
- Consider returning a result union instead of throwing for over-draw so the
  tool boundary can map it to a domain code without a harness error.
- Keep the full-removal behaviour; it is the reason the zero-quantity stage
  passes on these paths (stage 7).
