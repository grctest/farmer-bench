# Stage 2: Installation and validation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Gate | Behaviour | file:line | Evidence |
|---|---|---|---|
| Design validation | `validateTileSystem` rejects spacing/depth/coefficient outside `TILE_DESIGN_BOUNDS` and a non-positive/non-integer cost | `src/farmbench/engine/tile-drainage.ts:95-141` | source-verified |
| Install handler | `install_tile` (`field_work`, phase M/A/E) | `src/farmbench/tools/registry/field-work.ts:1381-1488` | source-verified |
| Rejections | missing/unknown field, already tiled, frozen ground (`soil.temperatureC <= 0`), insufficient funds | `field-work.ts:1387-1437`, `:1450-1462` | source-verified |
| Cost authority | `tileInstallationCostCents(field.acres, DEFAULT_TILE_SYSTEM)` = acres x 95,000 | `tile-drainage.ts:143-159`; `field-work.ts:1448` | source-verified |
| State write | `installTile` returns `{ tileInstalled: true, tile }` | `tile-drainage.ts:161-169`; `field-work.ts:1438-1445` | source-verified |
| Cash posting | one `structures` debit / `cash` credit via `postLedgerEntry` | `field-work.ts:1463-1482` | source-verified |

Caller design arguments (`spacingM`, `depthM`, `drainageCoefficientMmPerDay`,
`wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition`)
are echoed in `ignoredArgs` (`field-work.ts:1439-1448`) - **TD-05** (Low): the
engine supports a validated design band but the public tool can only install the
fixed default, so the advertised flexibility is unreachable.

A failed installation posts nothing: every rejection returns before the ledger
call. A second installation is refused with `VALIDATION_ERROR` "field is
already tiled", not a doubled grid. Stage verdict: **fully functional** with
TD-05.
