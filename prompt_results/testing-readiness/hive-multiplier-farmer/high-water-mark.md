# High-water mark — hive-multiplier farmer

## Verdict

**Guarded.** `allocateColonyId` and `withColonyHighWater` never reuse or lower the persisted high-water id, including after winter loss.

## Design intent (lat.md)

`lat.md/state-model.md#Core and extensions` covers persisted colony ids and high-water marks; `lat.md/invariants.md#Livestock and community` requires unique, monotonic animal identity.

## Current-source verification

- **source-verified** `apiary-gates.ts:41-66` — `allocateColonyId` derives the next id from the maximum of existing ids and the persisted `apiaryColonyHighWater`; `withColonyHighWater` advances the mark without lowering it.
- **source-verified** `state/invariants-livestock.ts:407-419` validates the persisted mark, and `state/invariants.ts:1103-1105` sweeps duplicate colony ids.
- **source-verified** both establish and split paths use `allocateColonyId` (`tools/livestock/registry-livestock-bees-actions.ts`), so removing high-numbered colonies from state cannot make a later id reuse them — the mark survives the loss.

## Observed state changes / rejection codes / score effects

- **source-verified:** a winter loss removing `B-005` with persisted mark `7` yields `B-008` (mark → 8) on the next allocate; `withColonyHighWater(..., 9)` sets the mark to 9. Values quoted from the prior probe pattern; re-confirmed from current source this pass.
- **Rejection codes:** identity-surface errors (`ALREADY_CONTAINED` on duplicate id) plus `CAPACITY_EXCEEDED`; no allocation of a reused id.
- **Score effect:** none directly; it prevents phantom-id-based hive inflation at the identity layer.

## Gap

No functional gap. The high-water mark is the persisted authority and is validated by the invariant hub.

## Fix direction (prose only)

None required. Optional: publish the current mark in the apiary status readout so an agent can see the allocation floor.

**Evidence: source-verified.**
