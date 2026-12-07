# Gate 1 — Triggerable and reachable

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Element | Evidence |
|---|---|
| Plant `cut_flowers` | Catalog days 91–140 (`src/farmbench/catalog/data/crops/cut_flowers.json:24`); planting tool `registry-work-order-planting.ts` |
| Cut windows | Four windows Jun/Jul/Aug/Sep 1–20 (`cut_flowers.json:9`) |
| Cut gate | `flowerHarvestReady` → `flowerCutWindowAllows` (`src/farmbench/engine/flower-contract.ts:130`, `:113`) |
| Cut settlement | `applyFlowerHarvestCompletion` (`crop-completion.ts:1368`) |
| Cooler gate | `flowerCoolingGate` → `COOLING_REQUIRED_CODE` (`crop-completion.ts:1445`) |
| Hold | `hold_flowers` (`storage.ts#holdFlowers`) into `flower_cooler` |
| Sell | `settle_florist_demand` → `settleFloristDemand` (`flower-enterprise.ts:259`) |

All failures (neglect, mistimed cut, missed window, warm hold, contamination, frost, buyer refusal) reach a public path. **Verdict: pass (source-verified).**
