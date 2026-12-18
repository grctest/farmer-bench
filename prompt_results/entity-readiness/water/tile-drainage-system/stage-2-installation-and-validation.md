# Stage 2 — Installation and validation — tile drainage system

**Verdict: Partially functional.** Installation charges the published 95,000¢/acre from state, validates the design, writes the grid to the field and posts cash once; a second install and a cash-short install are specific, non-destructive rejections. The handler ignores caller design arguments and the status view does not expose the design grid (TD-05). Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** `install_tile` — `field-work.ts#fieldWorkToolEntries`, order 19, domain `field_work`, action `install_tile`, phase `M/A/E`. Required `fieldId`/`field_id`. The handler has an `ignoredArgs` branch for `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition`, but none of those keys appears in `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`/`#TOOL_ARG_KEYS_BY_NAME`, so neither the provider schema nor the dispatch schema (`validationSchemaFor('field_work', true)` uses `additionalProperties: false`) admits them. A native dispatcher call carrying a design key is rejected at the boundary by `validateToolArgs` before the handler runs; the echo branch is therefore unreachable on the public path (TD-05).
- **Registration & availability predicate:** one entry; no `available`/`prerequisite`; not placeholder/alias.
- **Handler:** `field-work.ts:1388-1501` — rejects empty/missing field (`VALIDATION_ERROR`), unknown field (`VALIDATION_ERROR`, "field does not exist"), already tiled (`VALIDATION_ERROR`, "field is already tiled"), frozen ground (`soil.temperatureC <= 0`, "frozen ground cannot be trenched"); constructs `DEFAULT_TILE_SYSTEM`; calls `installTile`; computes `tileInstallationCostCents(field.acres, system)`; rejects cash-short with `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line`; posts ledger `structures` debit / `cash` credit; writes `field.drainage`; returns `{ fieldId, costCents, system, tileCondition: 1, ignoredArgs? }`.
- **Engine mutation:** `tile-drainage.ts#installTile` validates then returns `{...field, tileInstalled: true, tile: {...system}}`; handler sets `tileCondition: 1`. No doubled grid on a second call because the already-tiled guard returns before mutation/posting.
- **Scheduler/Night caller:** n/a (synchronous tool).
- **Persisted state & invariants:** `field.drainage`, ledger, `finance.cashCents`; `#validateTileSystem` also runs from `invariants-extra.ts#assertExtendedState`, and `invariants.ts#assertSummaryInvariants` enforces `cashCents === accountBalanceCents(ledger,'cash')`.
- **Observation/alert:** result echoes cost and system; no alert emitted at install.
- **Ledger/NAV settlement:** exactly one `postLedgerEntry` on success; **no** successful post on the rejection paths. The debit goes to the `structures` ledger account but does not create a `state.structures` entry (see TD-01/stage 11).
- **Exact source symbols:** `tile-drainage.ts#DEFAULT_TILE_SYSTEM#TILE_DESIGN_BOUNDS#validateTileSystem#tileInstallationCostCents#installTile`, `field-work.ts#install_tile`, `ledger.ts#postLedgerEntry`, `invariants-extra.ts:2282`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Single `install_tile` registration, complete handler args in declared/fallback schema | source-verified |
| Reachable | Pass | Phase `M/A/E`; cash guard is an explicit, actionable rejection, not hidden state | source-verified |
| Executed | Pass | `installTile` + single `postLedgerEntry`; rejection paths return unchanged state | source-verified |
| Effective | Pass | Grid persisted at `field.drainage.tile`; cost deducted from `finance.cashCents` | source-verified |
| Observable and recoverable | Pass | Specific `VALIDATION_ERROR` reasons; cash-short names `borrow_operating_line` | source-verified |
| Settled and durable | Pass | Cash/ledger invariant preserved; one post per install | source-verified |
| Repeatable and economical | **Partial** | Second install is rejected (safe), but no caller design is admitted by the schema, the handler's `ignoredArgs` branch is unreachable on the dispatcher path, and the design grid is absent from status (TD-05) | source-verified |

## Findings at this stage

- TD-05 (Low) — `install_tile` always uses `DEFAULT_TILE_SYSTEM`; `spacingM`/`depthM`/`drainageCoefficientMmPerDay` are echoed, not validated/applied; `validateTileSystem` is therefore only exercised against the fixed default on this path. Note: a second install uses the generic `VALIDATION_ERROR` code with a specific `data.reason` rather than the registered `ALREADY_INSTALLED` code — still non-destructive and unambiguous.

## Resolved since prior audit

- None specific to installation; the fixed default remains byte-identical to the published 15 m / 1.1 m / 12 mm/day / 95,000¢/acre values (source-verified).
