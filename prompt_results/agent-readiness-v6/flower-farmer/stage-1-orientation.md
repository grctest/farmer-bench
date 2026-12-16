# Stage 1 — Orientation

**Verdict: fully functional.** The agent can discover a bloom-capable crop id, the bunch unit, the cooler asset, the florist channel and the next enabling tool before buying seed.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | catalog crop rows carry `category: 'flowers'`, `yieldUnit: bunch/ac`, `bunch` price; cooler structure is a readout | source-verified |
| Effective | pass | `FLOWER_CROP_IDS` = `cut_flowers`, `sunflower_flowers` (`catalog/schemas.ts:69`); `FLOWER_SALE_UNIT` = `bunch`, `FLOWER_YIELD_UNIT` = `bunch/ac` (`flower-contract.ts:25-26`); `florist_direct`/`flower_cull` in `markets.json:101` | source-verified |
| Observable | pass | observation alerts resolve `hold_flowers` to the real tool (`observe-alerts.ts:4526,4611` via `enabling-tool-aliases.ts`) | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation`, `get_market_channels`.
- Engine read: `FLOWER_CROP_IDS`, `isFlowerCropId`, `FLOWER_STEMS_PER_BUNCH`, `FLOWER_NET_WEIGHT_LB_PER_BUNCH` (`flower-contract.ts`), grade ladder `FLOWER_GRADES` (33-39), `flowerEnterpriseObservation` (`flower-enterprise.ts:927`).
- Persisted state: field stand, inventory flower lots, cooler structure.
- Observation: flower desk/alert readouts.
- Ledger/NAV: no flower-specific bucket (FF-1).

## Notes

Discovery is complete except that the documented cooler action name (`hold_flowers`) is not a real tool (FF-2); the observation alias does point the agent at `hold_produce`.
