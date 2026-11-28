# Stage 1 — Orientation — mixed flower + oilseed farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_fields`, `get_field_status`, `get_market_offers`, `get_observation` | `tools/registry/observability.ts#observabilityToolEntries` | single registrations | source-verified |
| Reachable | crop distinction | `catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`, `engine/flower-contract.ts#isFlowerCropId` | `cut_flowers`/`sunflower_flowers` vs oilseed `sunflower` | source-verified |
| Reachable | both price sets | `catalog/data/markets/markets.json` (`florist_direct`, `oil_crush`) | bunch premium and lb oil prices | committed-artifact |
| Reachable | ranking | `engine/varieties.ts#varietiesForCrop`, `#rankVarieties` | no flower variety rows (MX-04) | source-verified |

## Trace

- **Exposed / reachable:** flower block and oilseed block are distinguishable by id/unit; both price sets are visible.
- **Executed:** dispatcher gating source-verified only.
- **Effective:** crop identity is state-derived.
- **Observable:** no flower-variety ranking.
- **Settled / repeatable:** n/a to a read stage.

## Gaps

- AUD-01 (High) stale premise; MX-04 (Medium) no flower variety rows.

## Verdict rationale

Block and price discovery works; variety comparison for the flower block does not.
