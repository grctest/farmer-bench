# Stage 7 — Bound path

## Question

Does an activated order deduct seed exactly once at the right moment?

## Intended contract (docs)

`lat.md/crop-operations.md#Operation handlers:45` says work-order completion handlers translate accepted operations into crop state changes; `lat.md/finance.md#Ledger:9-11` says every money movement is a balanced posting; `lat.md/invariants.md#Invariant hub:11` checks non-negative safe-integer sweeps and ledger/cash equality on every tick.

## What works

- For the **bound path**, seed is deducted exactly once and the amount is `seedUnits` from inventory: `--seed 1` `probes/out-binding.json` shows the first order `OK`→`active` with seed `400000→240000` and `probes/out-seed-postings.json` shows exactly one `Crop seed use corn` posting (seed debit 144000c / inventory credit 144000c). `probes/out-settlement.json` confirms **0** additional seed was spent during all subsequent settlement (`seedSpentDuringSettlement:0`, `seedValueSpentDuringSettlement:0`) while both orders completed and both fields grew corn.
- The two accounting paths are internally balanced: inventory draw-down adjusts `valueCents` proportionally (`registry-work-order-planting.ts:780-805`), and the provisional path posts debit `seed` / credit `cash` (`826-843`). No double charge was observed for a bound order.
- `applyCropWorkOrderCompletion` (`engine/crop-completion.ts`, cited by `lat.md/crops.md#Crop development:17`) settles plant work into a real `cropStand`, so a bound seed charge buys a real stand.

## What is broken or missing for an AI agent

- The "right moment" is wrong for an order that is **not yet bound**: as staged in 4 and 6, the identical once-only charge happens at creation for a `QUEUED` order with no slot. The mechanic is correct in amount and idempotence; it is mis-timed relative to the documented activation gate.
- Cancellation of a queued order does not reverse the charge (`probes/out-provisional-cancel.json`, `refundedCents:0`), and there is no `seed_return` account posting to observe. An agent cannot recover the seed of a cancelled order through the public tool surface.
- The seed ledger postings are not linked to a `workOrderId`, so an agent cannot attribute a seed charge to a specific order from the ledger alone (postings carry only the memo `Crop seed use <crop>`).

## Fix

1. Defer the single seed charge to the binding/promotion event with a `workOrderId`-keyed idempotency guard (F1) so "exactly once" and "right moment" coincide.
2. On `cancel_work_order` of an unbound order, reverse the seed inventory/ledger posting, or expose a `refund_seed` tool.
3. Add `workOrderId` to the seed posting memo/data so charges are attributable.

## Evidence citations

`src/farmbench/tools/registry-work-order-planting.ts:780-843`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `--seed 1` probes `out-binding.json`, `out-seed-postings.json`, `out-settlement.json`, `out-provisional-cancel.json`.
