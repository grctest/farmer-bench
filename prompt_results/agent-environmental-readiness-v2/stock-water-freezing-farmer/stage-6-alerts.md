# Stage 6 — Alerts

**Question:** do `waterOpsAlerts` / `thermalReserveForHerd` warn before thirst kills?

## Source-verified mechanics

- `waterOpsAlerts(state)` (`src/farmbench/engine/water-operations.ts:630-666`) emits high-severity frost-arm alerts and medium-severity `Stock water freezing on <herd>` alerts, but only for entries in `ops.troughChecks.slice(-3)` where `check.clear === false`.
- `checkStockWater` itself emits a `STOCK_WATER_FROZEN` notice when ice-breaking is charged (`water-operations.ts:463-479`).
- The tick's `thermalReserveForHerd` writes `waterQuality.frozenFraction` and `waterAvailabilityForHerd` publishes warnings through the Night notices (`src/farmbench/engine/livestock-tick-helpers.ts:180-210`), and `get_observation` surfaces frozen share directly.
- `manage_water_ops action=status` returns `alerts: waterOpsAlerts(state).map(a => a.id)` (`registry/water-operations.ts:240`) — ids only, like the work-window tool.

## Gaps / broken

- **No proactive freeze alert.** `waterOpsAlerts` can only report a herd the agent already checked; a herd with no `troughChecks` entry is silent even at −20 °C. The warning therefore cannot precede the first check, which may be after losses start.
- Prompt-cited `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` exists at :182 but is **not exported** — it cannot be called or imported by tools/tests; it is reached only through `advanceHerdForTick` at :879.
- Alert payload through the tool drops message/severity; the agent must read `get_observation` for actionable text.

**Verdict:** partial — alerts are reactive and the cited tick symbol is private. **Runtime-probed: none.**
