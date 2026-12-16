# Verification - broilers

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`;
natural HPAI draw only there); observability `full`; detail `herd`; perturbation `baseline`;
difficulty `standard`; stance `pragmatist`; horizon 365 (730 carry-over). No runtime probe
authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES`, `#broilerPhaseForAge`,
  `#rationSwitchPenalty`, `#heatIntakeFactor`.
- `src/farmbench/engine/livestock-sale-gate.ts#BROILER_MIN_MARKET_DAYS`,
  `#BROILER_LATE_SALE_AFTER_DAYS`, `#livestockSaleGate` (maturity branch and bypass flag).
- `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`,
  `#applyLateSaleDiscountCents`, `#processorDeliveryAcceptance`, `#withProcessorSlotBooking`.
- `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`.
- `src/farmbench/engine/poultry.ts#BROILER_GROWOUT_DAYS`, `#advanceLayerProgramNight`.
- `src/farmbench/catalog/data/animals/animals.json` `broiler` row (committed-artifact).

## Replay / year-boundary assertions

- Health, weight, phase, litter, disease, withdrawal and disposal keys are not cleared at day 365.
- A new batch gets new ids and does not inherit the old batch's ledger liabilities.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
