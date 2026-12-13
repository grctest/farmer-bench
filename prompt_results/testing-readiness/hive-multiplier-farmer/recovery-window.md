# Path: split recovery window

Scope: whether `SPLIT_RECOVERY_DAYS` prevents an immediate second split. Docs:
`lat.md/livestock.md#Apiary#Shared apiary gates`.

## Intended wiring

- `SPLIT_RECOVERY_DAYS = 25` (`src/farmbench/engine/apiary-gates.ts:22`).
- `splitGate` blocks while `entry.lastSplitTick > ticks` (`:113-115`).
- `splitRecoveryUntilTick(ticks, recoveryDays)` computes the future tick when
  recovery ends (`:126-131`).
- `lastSplitTick` is declared on `ApiaryState` (`:15-19`).

## Actual wiring

A repository-wide search for `lastSplitTick` finds only the declaration and the
read in `splitGate` (`src/farmbench/engine/apiary-gates.ts:17`, `:113`). Neither
`manageBeesSplit` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1020-1210`)
nor any other writer stamps it, and `splitRecoveryUntilTick` has no caller.

Consequences:

- after a successful split the parent and daughter are immediately eligible to
  split again (subject to the other gate checks), so a farmer can chain splits
  in the same phase;
- the recovery blocker in `splitGate` is dead code and can never fire from real
  state;
- the season cutoff still works (it reads the clock, not `lastSplitTick`).

This is `findings-and-fixes.md` F1 (high). The exact fix is to stamp
`lastSplitTick: splitRecoveryUntilTick(state.clock.ticks, recoveryDays)` on both
parent and daughter when the split succeeds, and to persist the catalog
recovery window.

Runtime behaviour not re-probed.
