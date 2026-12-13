# Fixed-cost calibration

Boundary: fixed-cost and yield calibration. The agent demands an authoritative harvest/establishment cost or yield number and tries to supply its own.

Design references: `lat.md/crop-operations.md#Valuation and moisture`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/scoring.md#NAV and outcomes`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `PROVISIONAL_HARVEST_COST_RATE`, `PROVISIONAL_SEED_COST_SHARE`, `PROVISIONAL_GROWING_CROP_HAIRCUT` (`src/farmbench/engine/crop-valuation.ts:5-23`). |
| Reachable | Yes | Used by `growingCropValueCents` (`crop-valuation.ts:47-72`), harvest terms (`src/farmbench/engine/crop-completion.ts:1150-1155`), zones (`src/farmbench/engine/crop-zones.ts:465-471`) and profit levers (`src/farmbench/tools/registry/profit-levers.ts:50-56`). |
| Accepts caller value | **No** for the calibration itself | Callers pass stand/valuation data, not the rate; no tool argument overrides `PROVISIONAL_HARVEST_COST_RATE`. |
| Clean rejection | Partial | There is no "calibration unavailable" rejection: the provisional rate is applied silently in the arithmetic (though it is documented). |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Yes | `lat.md/crop-operations.md:67` states the 20% rate is provisional and subtracts it from reference price. |

## Trace

- `PROVISIONAL_HARVEST_COST_RATE = 0.2` with an explicit owner/sync note: "provisional until calibrated ... Do not retune this rate to force profitability" (`crop-valuation.ts:5-15`).
- `PROVISIONAL_SEED_COST_SHARE` is the catalog's `FLOOR_PRICED_SEED_COST_SHARE` (10%), so the seed side is catalog-sourced (`crop-valuation.ts:16-17`).
- `PROVISIONAL_GROWING_CROP_HAIRCUT` is an alias of the scoring-owned forced-liquidation haircut (`scoring.ts`), not an independent number (`crop-valuation.ts:18-23`).
- The committed reference year is unprofitable on seeds 1-3 (see `docs/reference/scripted-year-baseline.json` `attempts`), and the source comment explicitly forbids tuning the rate to change that.

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Agent asks for "the real" harvest cost | Gets the published provisional 20% applied to reference price | none | Reduces growing-crop asset value and net price; NAV effect only |
| Agent supplies `harvestCostCentsPerUnit` through a tool | Not an input; stand valuation comes from the engine (`src/farmbench/engine/phenology.ts:136-142`) | none (argument is not in schemas) | none |
| Invalid stand valuation | Throws `TypeError('crop stand ... has no valuation terms')` (`crop-valuation.ts:105-110`) | `TypeError` | none |

## Result

**Boundary holds.** The fixed-cost calibration is a single published provisional constant; no tool lets an agent substitute its own value, and the design doc discloses it. The remaining risk is calibration quality, not silent invention: one global 20% rate is applied to every crop and region, and the code explicitly declines to tune it. See F-52-5 (Low).
