# Invariant coverage for withdrawal

Covers `lat.md/invariants.md#Livestock and community` (committed-artifact) against source
(source-verified).

## What the hub checks

`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) composes per-domain
checks. In the livestock domain, `invariants-livestock.ts` validates herd shape, non-negative
reserves, `healthPct` 0..100, sow head, apiary fields and contracts, and the foundation
module bounds persisted worker-illness durations and note lengths.

## What it does not check

A search of the invariant modules for `withdrawal` finds only a foundation bound on
`record.withdrawalNote` length. There is no invariant asserting that a herd's head or a lot's
quantity did not decrease while a treatment course was outstanding, nor that a sale movement
lacks an active withdrawal stamp. The no-sale-under-withdrawal property is enforced by the
tool-layer gates (`livestockSaleGate`, `honeyTradeBlocked`, `milkOutletBlock`,
`lotConsumptionBlock`), which a persisted or replayed state could in principle violate
without the hub noticing.

## Why it matters

`assertStateInvariants` runs on Night close and on every persisted read, so a cross-check
here would catch a settlement path that forgot the gate. Its absence means the guarantee
rests entirely on every outlet remembering to call the gate.

## Observed outcome

No corrupt state is produced by a rejected tool call; the gap is detection depth, not a
live mint.
