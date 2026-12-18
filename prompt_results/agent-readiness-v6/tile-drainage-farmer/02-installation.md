# Stage 2 — Installation (`install_tile`)

**Stage verdict:** Partially functional. The real install loop (field lookup, frozen-ground gate, cash gate, engine install, ledger post, invariant-bound state) works, but the handler discards every caller design/geometry argument and installs a hard-coded system, leaving the whole waterway/wet-spot branch of the drainage tech tree unreachable (TD-01/D-02, TD-04), and the cost is capitalized rather than expensed (D-01).

Seed `1` / standard / opening with no `drainage` seam / 365 days. **No runtime probe** — all claims **source-verified** unless labeled.

## Public contract

| Item | Value |
| --- | --- |
| Tool / action | `install_tile` / `install_tile` |
| Registration | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, order 19, domain `field_work`, phase `M/A/E`, description "Install subsurface tile drainage on a field at catalog cost; drained fields reopen sooner when saturated." |
| Schema | generated fallback via `input-schema-fallbacks.ts#fallbackArgKeysFor('install_tile')`; JSON table `input-schema-fallbacks.json#tools.install_tile` admits `fieldId`, `field_id`, `action`, `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` |
| Availability | phase M/A/E only; no state predicate; `availableToolsForState` (`registry.ts:1054`) applies |
| Dispatcher | `normalizeToolArgKeys` then `validateToolArgs` before invoke (`dispatcher.ts:1361–1362`); validation schema is the closed domain-wide `validationSchemaFor('field_work', true)` (`registry.ts:260–279, 884`), whose `VALIDATION_ARG_KEYS` includes the design keys via `ALL_TOOL_ARG_KEYS` (`registry.ts:638–653`) — so the keys genuinely reach the handler |
| Handler | `field-work.ts:1388–1501` |
| Engine mutation | `src/farmbench/engine/tile-drainage.ts#installTile` (161–168), `#tileInstallationCostCents` (143–157), `#validateTileSystem`/`TILE_DESIGN_BOUNDS` (84–140) |
| Ledger | `postLedgerEntry(state.ledger, state.clock, 'Tile installation', [debit structures, credit cash])` (`field-work.ts:1461–1473`) |
| Invariants | `assertFieldDrainage` in engine + `assertDrainageState` (`state/invariants-extra.ts:2267–2283`) validate bounds on every night close / snapshot read |
| Observation | `get_field_status` publishes the resulting `drainage` (`observability.ts:634`); `get_drainage_status` publishes condition/effective capacity (`infrastructure.ts:993–1004`) |

## Trace by gate

- **Exposed / Reachable / Executed — Pass.** One registry entry, M/A/E, provider-visible, generated schema admits `fieldId`/`field_id` and every ignored design key; dispatcher routes to the real handler. `installTile` calls `validateTileSystem` on the (default) system before writing, and `assertFieldDrainage` on the incoming field.
- **Gates actually enforced by the handler:**
  - field id required (`field-work.ts:1391–1397`) and field must exist (`1398–1407`);
  - already-tiled refusal (`1408–1414`);
  - frozen ground: `field.soil.temperatureC <= 0` → `VALIDATION_ERROR` with reason `frozen ground cannot be trenched` (`1415–1421`);
  - cash: `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` (`1450–1460`);
  - cost = `tileInstallationCostCents(field.acres, system)` with `system = DEFAULT_TILE_SYSTEM` (`1422, 1449`) → 95,000 c/acre × whole acres (`tile-drainage.ts:70–75, 143–157`). The "catalog cost" in the description is a published code constant, not a catalog row (**source-verified**).
- **Effective — Partial.** The installed tile persists (`drainage.tileInstalled: true`, `tile: {...DEFAULT_TILE_SYSTEM}`, `tileCondition: 1`) at `field-work.ts:1432–1488` and immediately raises `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185–203`) and `drainageTrafficabilityGain` (`tile-drainage.ts:369–381`); the live soil-water path consumes it in stage 3. **But**:
  - **TD-01/D-02 (Low):** `const system: TileSystem = DEFAULT_TILE_SYSTEM` (`field-work.ts:1422`); the caller's `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` are filtered into `ignoredArgs` (`1423–1431`) and echoed in the result (`1498`). `TILE_DESIGN_BOUNDS` (`tile-drainage.ts:84–92`) is therefore never applied to a caller design — only to the constant.
  - **TD-04 (High):** `priorDrainage` pins `wetSpotFraction: 0` and `waterwayFraction: 0` (`field-work.ts:1432–1438`), and the contractor tiling path does the same (`src/farmbench/engine/coop-system.ts:917–923`). A grep over `src/farmbench` finds **no** public writer that sets either fraction positive (the only positive value is in `src/farmbench/validity/metamorphic.ts:315`, a non-play fixture). Consequences: `waterwayConveyanceShare` is always 0 (`tile-drainage.ts:362–366`), `waterwayAnnualMaintenanceCents` always 0 (`668–673`), `wetSpotPondingDays` returns 0 (`346`) so tiled `pondDepthMm` is always 0, and `waterwayCondition` never changes sediment loss. `get_drainage_risk` still publishes `sedimentLossKgHa` (`observability.ts:2474–2481`) from that inert path — materially misleading.
- **Settled / durable — Partial (D-01).** Ledger debit is `structures` (an asset account, `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`), credit `cash`; NAV `structures` is computed from `state.structures[]` plus registered infrastructure/manure facilities (`src/farmbench/engine/scoring.ts#rawNavSums`, lines 784–796), **not** from the ledger `structures` balance. The install therefore removes cash but adds no scored asset, and never appears as a P&L expense.
- **Repeatable / economical — Partial.** A second install is refused (`already tiled`); the guard paths fail safely. No profitability claim is made from source alone (see `07-profit.md`).

## Evidence matrix

| Gate | Status | Source symbol(s) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `field-work.ts#fieldWorkToolEntries:1379–1386`, `registry.ts#TOOL_BY_NAME/#exportToolSchemas` | source-verified |
| Reachable | Pass | `registry.ts#availableToolsForState`, `registry.ts#validationSchemaFor:260–279` | source-verified |
| Executed | Pass | `dispatcher.ts:1361–1362`, `field-work.ts#invoke:1388–1501` | source-verified |
| Effective | Partial — TD-01/D-02, TD-04 | `field-work.ts:1422–1447`, `tile-drainage.ts#installTile/#TILE_DESIGN_BOUNDS`, `coop-system.ts:917–923` | source-verified |
| Observable/recoverable | Pass | `observability.ts:634`, `infrastructure.ts:993–1004`, rejection codes `VALIDATION_ERROR`/`INSUFFICIENT_FUNDS` | source-verified |
| Settled/durable | Partial — D-01 | `field-work.ts:1461–1481`, `ledger.ts#postLedgerEntry`, `scoring.ts#rawNavSums:784–796`, `state/invariants-extra.ts#assertDrainageState` | source-verified |
| Repeatable/economical | Partial | `field-work.ts:1408–1414` (duplicate guard) | source-verified |

**Runtime behavior not re-probed.**
