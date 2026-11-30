# Stage 1 — Identity and field state

**Verdict: fully functional** (source-verified). A tile system is per-field `FieldDrainage` state, not a catalog source.

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `get_drainage_status` (`tools/registry/infrastructure.ts:818`), `get_drainage_risk` (`observability.ts:2219`), `get_field_status.drainage` (`observability.ts:565`) |
| Reachable | PASS | field-seam read; no hidden prerequisite |
| Executed | PASS | pure readers over `state.fields[].drainage` |
| Effective | PASS | `tile-drainage.ts#DEFAULT_TILE_SYSTEM:68-73` = 15 m / 1.1 m / 12 mm/day / 95,000¢; validated at `invariants-extra.ts:1874` |
| Observable/recoverable | PASS | condition %, effective mm/day, blowout flag, waterway condition all published |
| Settled/durable | PASS | persisted on `FieldState.drainage` across ticks |
| Repeatable | PASS | reader is idempotent |

**Trace:** `TOOL_REGISTRY` → `get_drainage_status` → `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:178`) → `assertFieldDrainage`/`validateTileSystem` → field status; no ledger write. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/water.ts#selectWaterSource`, `tools/registry/water.ts#buy_water_right`. No dispatcher probe, live provider, `bun test` or full suite was run.
