# Stage 2 — Purchase

**Question:** is `buy_sensor` exposed, routed and a real cash debit under a fixed seed?

**Source-verified — yes.** `src/farmbench/tools/registry/info-economy.ts#buy_sensor` (lines 259-375) resolves a catalog sensor via `sensorDefinition`, validates quantity 1–10, requires a field id for field devices (coverageAcres !== null), checks `MAX_SENSORS = 40`, verifies `state.finance.cashCents >= costCents` and owner hours against `MAX_OWNER_WORK_HOURS_PER_DAY`, then calls `payCash(state, costCents, …, 'equipment')` and `addOwnerHours`. It returns `code: 'OK'` with `costCents`, `ownerHours` and the installed records. Registered at order 79, phase `*`, and reached through `TOOL_REGISTRY`/`dispatcher.ts#findTool`.

The debit lands in the ledger, not just a displayed field: `payCash` is imported from `info-common.ts` and posts cash. `withInfo` persists the new `info.sensors` list, and the returned state also appends to `state.sensors` (stage 3).

**Runtime status:** not probed (`bun` unavailable); the debit claim is source-verified, not an executed `--seed 1` observation.

**Verdict:** functional. No finding.
