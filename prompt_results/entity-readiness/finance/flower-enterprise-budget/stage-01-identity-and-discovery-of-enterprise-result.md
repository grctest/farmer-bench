# Stage 01 — Identity and discovery of the enterprise result

**Verdict: Partial — enterprise identity live; no integrated budget result (FBE-01/FBE-02).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `cropEconomicIndicators` / `grossRevenueCentsPerAcre` / `provenanceGaps` compute a flower enterprise on bunch basis | `catalog/economics.ts#cropEconomicIndicators:167-200`, `#grossRevenueCentsPerAcre:61-80`, `#provenanceGaps:203-216` | Generic helper; yield unit `bunch/ac` and price unit `bunch` match → gross = 12,000×650¢ for `cut_flowers`, 5,400×900¢ for `sunflower_flowers`. Provenance is `estimate/low` (reported as gaps). | S |
| Two flower crops not collapsed into oilseed | `engine/flower-contract.ts#FLOWER_CROP_IDS` re-export at `3-7`, `#isFlowerCropId:67-69`; `catalog/data/crops/cut_flowers.json` `category:'flowers'`, `yield_ceiling.unit:'bunch/ac'`; `sunflower_flowers.json` likewise; oilseed `sunflower` stays `lb` (CA `flowers.md`) | Closed set of two; oilseed distinct | S/CA |
| Revenue, cost and margin state/ledger-derived | `catalog/economics.ts` derives paper indicators from catalog only, not ledger; no per-cut realised margin helper exists | FBE-02 | S |

## Complete trace

- **Tool / discovery**: no `flower_enterprise_budget` tool; `get_crop_guide` / `get_field_budget` are generic (CA `tool-catalog.md`).
- **Registration / availability**: n/a — no tool to expose.
- **Handler / engine mutation**: none.
- **Engine reads**: `catalog/economics.ts#cropEconomicIndicators` is used by catalog lint/read paths, not by settlement; `engine/crop-valuation.ts:57-64` values uncut flower cycles from `flowerCutting` counters.
- **Scheduler / Night caller**: `engine/flower-quality.ts#advanceFlowerQuality` decays held lots at Night; `engine/crop-completion.ts` handles cut settlement (CA `flowers.md#Repeat-cut lifecycle`).
- **Persisted state / invariants**: `stand.flowerCutting` (`flower-contract.ts#FlowerCuttingState:150-157`), graded lot rows.
- **Observation / alert**: no flower margin in `buildObservation` (FBE-03).
- **Ledger / NAV**: generic crop-sale posting; no enterprise ledger.
- **Evidence class**: S/CA; no runtime probe.
