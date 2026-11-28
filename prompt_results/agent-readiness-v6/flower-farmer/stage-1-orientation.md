# Stage 1 — Orientation — cut-flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** (current source reads); runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_field_status`, `get_profit_levers`, `get_observation` | `tools/registry/observability.ts#observabilityToolEntries` | single registry entries; provider-visible | source-verified |
| Reachable | `get_crop_guide` | `catalog/crops.ts#parseCropCatalog`, `catalog/schemas.ts#FLOWER_CROP_IDS` | both flower ids load with `category:'flowers'` and cutting plans | source-verified |
| Effective | inventory read | `engine/flower-contract.ts#FLOWER_SALE_UNIT` | `bunch` unit discoverable on flower lots | source-verified |
| Reachable | florist channel read | `catalog/data/markets/markets.json` (`florist_direct`) | channel id, crop scope and `bunch` capacity visible | committed-artifact |
| Reachable | cooler asset | `tools/registry/storage.ts#holdFlowers` | holds ornamental lots but no cooler asset/capacity exposed | source-verified |

## Trace

- **Exposed:** catalog and observability tools are single-registered; `TOOL_BY_NAME` throws on duplicates (`tools/registry.ts#TOOL_REGISTRY`).
- **Reachable:** the agent can discover `cut_flowers` / `sunflower_flowers`, a `bunch` unit and `florist_direct` before buying seed.
- **Executed:** dispatcher validation/normalization applies (`runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`) — source-verified only.
- **Effective:** crop identity and units are state-derived, not caller labels.
- **Observable:** `get_observation` projects generic stand/lot state; no flower-specific alert line (see FF-04).
- **Settled / repeatable:** n/a to a read stage.

## Gaps

- FF-04 (Medium): no discoverable cooler asset or flower holding state.
- AUD-01 (High): prompt tells the agent no flower id/channel exists; source says otherwise.

## Verdict rationale

Discovery of crop id, unit and florist channel works; the cooler/next-enabling-tool disclosure and the stale premise keep the stage from "fully functional".
