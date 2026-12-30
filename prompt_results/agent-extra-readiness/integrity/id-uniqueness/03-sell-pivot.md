# Sell pivot

## What the loop needs

Sell livestock and machines so the collections shrink and ids are freed; then a later re-buy tests whether the allocator recycles a freed id.

## Source trace

- Livestock sell: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestock` (line 2770) calls `removeHeadAndValue` and writes `livestock[index] = ...` (lines 2996-3025). It **does not remove the herd row**; a zero-head herd remains in `state.livestock`.
- Machine sell: `src/farmbench/tools/registry/machinery.ts#sell_machine` (line 1503) filters the sold machine out of `state.machinery.machines` (via `sellMachine`).
- `lat.md/core-primitives.md#Identifiers` claims `nextSequenceNumber` prevents a cull-and-rebuy from minting a duplicate.

## Probe (seed 1)

| Action | Result | Collection effect |
|---|---|---|
| `manage_livestock {action:'sell', herdId:'H-001', head:60}` | `OK`; `H-001.head` becomes `0` | `state.livestock.length` stays `1`; `H-001` row still present; `herdIdHighWater` still `null` |
| `buy_machine {equipmentId:'skid_loader_bucket', used:true}` | `OK`, `machineId: "M-1"` | machines 10 → 11 |
| `sell_machine {machineId:"M-1"}` | `OK`, proceeds 16,646c | machines 11 → 10; `M-1` absent; `programsState.applications` retains `equipment_order:0|1|skid_loader_bucket|used|cash||M-1:M-1` |

`assertStateInvariants` passed after both sells.

## What works

- Machine sale really removes the machine and frees the `M-1` slot in `machinery.machines`.
- The sale re-prices from engine state (caller price labels ignored) and posts balanced ledger entries.

## What is broken / missing for an AI agent

- **The livestock collection never shrinks.** Selling all head leaves a zero-head herd row at `H-001`; the "shrink and free an id" half of the pivot is unreachable. This is an auditability/reachability gap, not a uniqueness violation.
- No path in the tree removes a herd row (`grep` for `livestock` filters shows only reads), so the persisted `herdIdHighWater` guard is never exercised by a same-species sell/re-buy.
- The freed `M-1` slot is kept reserved only accidentally: `nextMachineId` scans `programsState.applications`, not a persisted machine high-water. See finding F1 in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence class

`runtime-probed` (seed 1) + `source-verified`.
