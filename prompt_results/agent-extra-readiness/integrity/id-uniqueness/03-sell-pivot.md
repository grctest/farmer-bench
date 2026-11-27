# Stage 3 — Sell pivot

## Question

Does selling livestock/machines shrink collections and free ids without collision?

## Evidence

- **Runtime-probed:** `sell_machine({machineId:'field_cultivator_15ft'})` → `OK`, proceeds `421,500¢`, and the id disappeared from `state.machinery.machines` (10 → 9 machines).
- **Source-verified:** `tools/registry/machinery.ts#sell_machine:1493+` removes the machine from state after lien/lease/in-use guards; `assertUniqueIds` (`invariants.ts:1083-1086`) checks machine ids at each hub invocation.

## Verdict

**Works for the probed machine sale.** No finding at this stage.
