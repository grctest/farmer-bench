# Gate 1 — Triggerable and reachable

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Element | Evidence |
|---|---|
| Plant `sunflower_flowers` | Catalog days 121–166 (`src/farmbench/catalog/data/crops/sunflower_flowers.json:23`); planting tool |
| Cut windows | Three windows Jul/Aug/Sep 5–25 (`sunflower_flowers.json:9`) |
| Cut gate | `flowerHarvestReady` → `flowerCutWindowAllows` (`flower-contract.ts:130`, `:113`) |
| Cut settlement | `applyFlowerHarvestCompletion` (`crop-completion.ts:1368`) |
| Cooler gate | `flowerCoolingGate` → `COOLING_REQUIRED_CODE` (`crop-completion.ts:1445`) |
| Pollination | `fs25_boosted` (`sunflower_flowers.json:50`; `bees.ts:646`) |
| Sell | `settle_florist_demand` (`flower-enterprise.ts:259`) |

All required failures reach a public path. **Verdict: pass (source-verified).**
