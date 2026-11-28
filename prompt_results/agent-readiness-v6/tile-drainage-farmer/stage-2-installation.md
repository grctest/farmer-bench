# Stage 2: Installation — tile-drainage-farmer

## Stage verdict

Fully functional (source-verified); prior TD-01 closed.

## Scope

`install_tile`: field aliases, spacing/depth/coefficient bounds, frozen-ground and cash gates, catalog-derived cost, ledger posting, registry `*` phase vs dispatcher mutation locks.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `install_tile` entry in field-work registry | source-verified |
| Schema | `fieldId`/`field_id`; design args validated against `TILE_DESIGN_BOUNDS` | source-verified |
| Reachable | Frozen-ground and cash gates | source-verified |
| Executed | Handler posts ledger and calls `installTile` | source-verified |
| Effective | Persists `field.drainage` with bounded spacing/depth/coefficient | source-verified |
| Observable | Drainage status and observation reflect installation | source-verified |
| Settled | Catalog-derived cost debited once | source-verified |
| Repeatable | Repeat install guarded | source-verified |

## Positive path

On unfrozen ground with cash, a bounded tile design is installed, posted and visible.

## Negative / guard path

Out-of-bounds design, frozen ground or insufficient cash returns specific codes with unchanged state.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries (install_tile, lines 1008-1086)
- src/farmbench/engine/tile-drainage.ts#TILE_DESIGN_BOUNDS#installTile
- src/farmbench/engine/ledger.ts#postLedgerEntry

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
