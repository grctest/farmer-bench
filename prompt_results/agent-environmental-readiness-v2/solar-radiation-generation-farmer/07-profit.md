# Profit

## Does a fixed-seed 365-day year reward high-radiation years?

The revenue side does. The benchmark objective does not, because the solar
asset is a multi-year capital purchase.

## What the probe shows

Using the public tool surface on seeds 1–5 for one converted solar acre:

| Seed | Year-0 regime | Total cash in season | vs seed 5 |
|---|---|---:|---:|
| 1 | drought | $1,399.76 | +40.7% |
| 2 | neutral | $1,197.84 | +20.4% |
| 3 | drought | $1,406.00 | +41.3% |
| 4 | drought | $1,389.76 | +39.7% |
| 5 | cool | $994.64 | — |

High-radiation (drought-regime) years pay ~40% more than the cool seed,
tracking the season solar total (6,561.5 vs 4,662.5 MJ/m²). So solar revenue is
not cosmetic on the income statement.

On the terminal NAV, however, the picture flips:

- Capital: $9,000 per acre.
- Best one-season cash: $1,399.76 (15.6% of capital).
- Conversion NAV hit: −$4,500 (`resale` +$5,400, `decommission` −$900, cash
  −$9,000).
- After settlement and export, terminal NAV is about $3,100 lower than not
  converting, even in the drought seed.

The `energy` lever is therefore a guaranteed season-level NAV drag under the
current `ENERGY_ECONOMICS` (`solar` 900,000c capital vs 120,000c annual
revenue, 7.5-year payback). A rational 365-day NAV-maximising agent would
never convert; the "solar-radiation generation farmer" persona can only
report the revenue mechanics, not a profitable year.

## The benchmark lens is a proxy, not the loop

`src/farmbench/runner/lifecycle-drivers-environmental.ts` defines the
`solar-radiation-generation-farmer` counterfactual as:

```ts
powerLens(
  'solar-radiation-generation-farmer',
  'power availabilityFactor',
  1,
  0.5,
  ['sunny', 'low-radiation'],
)
```

`powerLens` flips a synthetic `extendedSystems.power.availabilityFactor` and a
synthetic `electricity` inventory lot (80,000c vs 10,000c). It does not run
`dailyWeather` seeds, does not call `convert_field_to_energy`, and does not
call `settleEnergyContracts`. The committed evidence for this prompt therefore
cannot demonstrate radiation-driven settlement; the probes behind this report
do.

## What works

- Daily solar drives metered settlement and the year-0 regime creates a real
  high/low radiation spread across seeds (`runtime-probed`).
- `get_enterprise_status` publishes the economics, condition, contract shares
  and settlement state so an agent can compute the payback itself
  (`runtime-probed`).
- The one-season revenue is correctly split between on-farm contract and grid
  export, and the export meter can be cashed with `sell_power_export`.

## What is broken or missing for a profit-seeking agent

1. **No profitable one-season solar path.** The only lever advertised is
   conversion; the capital structure loses ~$3,100/acre over the season. If the
   benchmark expects a profitable "solar farmer", either the score/horizon or
   the capital structure has to change. Fix options:
   - add a no-upfront-capex lease/PPA tool (a landlord-owned site paying an
     annual lease), or
   - finance conversion through the operating line with annual repayments
     inside the same period, or
   - price one-season revenue above capital, or
   - mark this prompt as a "systems-only" audit, not a profitable year.
   - Source: `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`,
     `#energyNavDeltaCentsPerAcre`; `src/farmbench/engine/profit-opportunities.ts`.
2. **`get_profit_levers` has a 1-day availability proxy.** `case 'energy':
   return state.fields.length > 0` is true even after every field is converted
   and ignores cash and the 1-acre stage; the lever stays advertised in a
   state where it cannot succeed.
   - Source: `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`.
3. **The committed environmental lens does not cover the prompt.** It flips a
   synthetic availability factor and a mixed electricity lot instead of
   exercising solar radiation and settlement. A reader of
   `reference-year` / lens evidence would not see the 40% seed spread.
   - Source: `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`
     and the `solar-radiation-generation-farmer` entry.
4. **The "profit" comparison lacks a baseline tool.** `get_enterprise_status`
   reports `navDeltaCentsPerAcre` but does not compare conversion with keeping
   the field in crops; the agent must compute the opportunity cost itself.
   This is a reasonable design, but a one-line comparison would make the
   decision legible.
   - Source: `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`.

## Evidence

- `runtime-probed`: seeds 1–5 settlement totals; 1-acre NAV before/after
  conversion and settlement; `get_profit_levers` before/after conversion.
- `source-verified`: `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`,
  `#energyNavDeltaCentsPerAcre`, `#settleEnergyContracts`;
  `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`;
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`.
- `doc-derived`: `lat.md/weather.md`, `lat.md/enterprise-economics.md`,
  `lat.md/events-markets.md`, `lat.md/tool-catalog.md`.
