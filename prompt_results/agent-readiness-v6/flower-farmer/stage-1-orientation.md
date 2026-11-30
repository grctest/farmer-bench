# Stage 1 — Orientation — cut-flower farmer (v6 re-run)

**Verdict:** Partially functional (premise correction AUD-01). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation` | `tools/registry/observability.ts#observabilityToolEntries` | read-only | source-verified |
| Exposed | flower crop ids | `catalog/schemas.ts:59-60,68#FLOWER_CROP_IDS`; `catalog/crops.ts` | bunch unit | source-verified / committed-artifact |
| Observable | enabling tool, bunch unit, cooler, florist channel | `engine/flower-contract.ts#FLOWER_SALE_UNIT='bunch'`, `lat.md/flowers.md`, `markets.json#florist_direct`/`flower_cull` | `get_profit_levers` | source-verified |
| Gap | prompt premise | prompt §4 says no flower crop/tool/unit/channel | all present in source | AUD-01 |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the five orientation reads can discover `cut_flowers`/`sunflower_flowers`, `FLOWER_SALE_UNIT='bunch'`, a buildable `flower_cooler`, `florist_direct`/`flower_cull` channels and the next enabling tool before buying seed. `lat.md/flowers.md` is the current design map. The only finding at this stage is AUD-01 (High): the prompt (and older audit folders) assert no flower enterprise, which current source contradicts; honoring the prompt's "do not cite hypothetical symbols" rule, every cited symbol exists.

Finding link: [AUD-01](../findings-and-fixes.md#aud-01--high--the-prompt-premise-is-stale-not-the-source).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
