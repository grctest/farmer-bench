# Stage 1 — Orientation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The agent can distinguish a flower block from the oilseed sunflower block and see both price sets and the next enabling tool.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| fields / stand status | `get_fields`, `get_field_status`, `observabilityToolEntries` | source-verified | supported |
| variety ranking for both blocks | `get_variety_ranking`, `engine/varieties.ts#varietiesForCrop`/`rankVarieties` | source-verified | **MX-04 fixed** |
| both price sets | `get_market_offers`, `engine/markets.ts` quote-unit overrides (bunch vs lb) | source-verified | supported |
| consolidated observation / enabling tools | `engine/observe.ts#buildObservation`, `flowerEnterpriseObservation` | source-verified | supported |

**Trace:** read-only registry entries → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; availability via `availableToolsForState`; dispatch via `invokeTool` + validation/normalization. No purchase or mutation required.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
