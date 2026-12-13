# Stage 1 - Identity and discovery of the enterprise result

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Identity

Both flower crops are first-class bunch crops:

- `cut_flowers`: `base_price {650c, bunch}`, `yield_ceiling {12,000, bunch/ac}`,
  `nitrogen_reference_lb_ac 130`, seed rate 45,000 seeds/ac
  (`src/farmbench/catalog/data/crops/cut_flowers.json`).
- `sunflower_flowers`: `base_price {900c, bunch}`, `yield_ceiling {5,400, bunch/ac}`,
  nitrogen 95, seed 18,000 seeds/ac.

`cropEconomicIndicators` (`src/farmbench/catalog/economics.ts`) is generic:
`grossRevenueCentsPerAcre` multiplies the yield ceiling by the base price **only when the
yield unit matches the price unit** - `bunch/ac` split to `bunch` equals the `bunch` base
unit, so a bunch basis is computed, not an oilseed bushel. `seedCostCentsPerAcre` and
`nitrogenCostCentsPerAcre` price the inputs, `provenanceGaps` reports estimate/low fields.
The readout is `registry/observability.ts` (get_crop_guide), which passes the catalog crop.

## Enterprise surface

- `get_flower_enterprise_budget` (`registry/diversification.ts`, order 136.5, domain
  `markets`, phase `*`) returns one crop's `flowerEnterpriseBudget` or the whole
  `flowerEnterpriseObservation`.
- `settle_florist_demand` (order 136.6, M/A/E) settles bunches against the seed-derived
  annual florist demand ledger.
- `buildObservation` carries `flowerEnterprise` when a flower crop has activity
  (`observe-views.ts` 4682 / 5154 / 3659-3666).

There is no single "enterprise result" object that joins the catalog per-acre indicators to
the engine budget; they are two separate readouts. That is a coherence gap, not a missing
enterprise.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Bunch basis for both crops | crop JSON `base_price`/`yield_ceiling`; `#grossRevenueCentsPerAcre` | source-verified |
| Provenance is declared | `#provenanceGaps`; crop `provenance` | source-verified |
| Enterprise budget is exposed | `registry/diversification.ts#get_flower_enterprise_budget` | source-verified |
| Observation view is wired | `observe-views.ts` flower view | source-verified |

## Verdict

Fully functional for identity/discovery. No Critical finding: the dated premise that the
flowers have no enterprise is stale in current source.
