# Stage 5 — Inventory consumption: is the downstream quantity decremented exactly once against a real balance?

**Contract (docs).** `lat.md/crop-operations.md#Value-added processing` and
`#Hauling and storage`: `consumeInventoryQuantity` is the single consumption
authority; uncapped caller quantities would mint cash, so callers cap first and
the helper rejects over-draws. `lat.md/crop-operations.md#Hauling and storage`
also notes the received-lot id is the haul idempotency key, so a replay cannot
double settle.

**The helper.** `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
(873-917):

- throws `RangeError` for an unknown lot (878-881), non-finite/non-positive
  quantity (882-884), and over-draw `quantity - lot.quantity > 1e-9` (885-889);
- removes the lot row entirely when `take >= lot.quantity` (890-893), so no
  zero-quantity residue is created;
- otherwise decrements `quantity` and pro-rates `valueCents` and
  `weanedPremiumCents` (894-916).

**Live callers (all pre-cap).** `value-added-processing.ts:1050`,
`diversified-enterprises.ts:1603`, `engine/markets.ts:1053`,
`markets-specialty.ts:1186/1552/1601`, `engine/flower-enterprise.ts:731`,
`engine/forage.ts:821/853`, `engine/perennial-blocks.ts:1216/1300`.
Because every live caller bounds the quantity before calling, over-consumption
and double-decrement are prevented; the helper is invoked at most once per
settlement path.

**What works (source-verified).** The decrement is against the real
`state.inventory` array returned by the helper and committed by the dispatcher;
value is conserved pro rata; a fully consumed lot disappears. The sale paths
call it after all gates and liens pass, so a rejected sale does not consume
stock.

**What is broken / missing for an agent.**

- **L3 (contract, not a mint bug).** The helper returns only the new inventory
  array; it does not report `consumed`/`shortfall` and does not assert the lot's
  unit. A future caller that forgets the pre-check receives a `RangeError`
  (classified as `HARNESS_ERROR` at the dispatcher) instead of a coded
  `INSUFFICIENT_INVENTORY` envelope the agent can act on. Current live callers all
  pre-cap, so this is a robustness gap, not a live double-mint.
- **L4.** No invariant requires a positive inventory quantity; the generic
  non-negative check (`src/farmbench/engine/state/invariants.ts:1558-1566`) and
  graded-stamp check (`invariants-extra.ts:2378-2400`) would allow a zero row if
  some future writer left one. No current producer does.

**Fix.** Return `{ inventory, consumed, shortfall }` and assert the unit, or
keep the throw and add a thin boundary wrapper (L3); add a positive-quantity /
`depleted` invariant (L4). Details in [findings-and-fixes.md](findings-and-fixes.md).

**Findings referenced:** L3, L4 (Low). Consumption against a real balance passes.
