# Stage 4 — Refill

**Verdict: Reachable, but free and non-idempotent.**

## Design intent

`lat.md/livestock.md#Apiary` names water as a colony input; the prompt asks for a real cost and unique-id repeatability.

## What works

- [source-verified] `manageBeesWater` (`tools/livestock/registry-livestock-bees-actions.ts:395-447`) validates `quantityL` against `COLONY_WATER_DEFAULT_L × 75` (300 L), locates the colony, refuses inactive colonies, caps the reserve at 300 L and mutates `colony.waterL`.
- [source-verified] It is reachable through `manage_bees action=water` (`registry-livestock-bees.ts:131`).

## What is broken or missing for the agent

- [source-verified] The action returns `costCents: 0`, `freeStockChore: true`, `waterNote: 'stock water is free and unbooked: no cash posting'` (`registry-livestock-bees-actions.ts:440-444`). No ledger entry is posted, so the counterfactual has no water cost (H-01).
- [source-verified] There is no `id`/`actionId` input or dedupe set: two identical calls add `quantityL` twice (subject only to the 300 L cap) (H-01).

## How to fix

- Add an optional unique `actionId` persisted per colony/day to make retries idempotent, and post a bounded haul/pump cost to the `feed`/`cash` ledger accounts instead of a free chore (H-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Refill action exists but is free/non-idempotent (High). Open lens-level caveats: High Refill is free and non-idempotent (see findings-and-fixes.md).
