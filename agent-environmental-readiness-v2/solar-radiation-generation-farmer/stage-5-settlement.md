# Stage 5 — Settlement (core gap)

Question: do varying electrons settle real revenue, and does sunlight drive it?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises`: `settleEnergyContracts` pays contracted revenue at most once per year. `README.md` warns to treat every mechanic as potentially advisory until source proves otherwise.

## What works (exposed + reachable + functional)

- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`:688-824`) is a real mutation. It computes `seasonSolarMj` (`:711-712`), derives `resourceKwh` from `energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)` (`:729-732`, helper `:99-109`), multiplies by `energyCapacityFactor(structure.condition)` (`:727-733`, helper `:111-115`), applies `Math.max(floorCents, meteredCents)` with a 40% contracted floor (`:95-97`, `:737-745`), posts `cash`/`other_income` (`:752-764`), credits the export meter (`:809-811`), and stamps settlement provenance (`lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `:794-800`). So sunlight **does** change revenue in magnitude, and panel condition derates it (probe: condition 100/50/10/0 → 121,776 / 60,888 / 48,000 / 48,000 cents; the floor binds at low condition).
- Tool exposure: `src/farmbench/tools/registry/diversification.ts:117-166` registers `settle_energy_contracts` (phase `M/A/E`); its handler derives the season solar total from live weather via `weatherForRunDay` (`:126-152`) and returns `weatherSource: 'state'`. `sell_power_export`/`settle_power_export` (`:167-244`) settle the accumulated meter through `power-system.ts#settlePowerExport` (`:358-439`), with caller price/quantity args explicitly ignored.
- Settlement is agent-invoked through the dispatcher (no night auto-settlement), which matches the persona: the agent chooses when to collect.

## What is broken / missing for an AI agent (Critical)

- **`energyWeatherSeedForState` (`:122-129`) reads `state.runConfig?.weatherSeed`, but nothing in `src/` ever writes that field.** Read-only probe of a canonical `createRun({seed:'1'})` returned `weatherSeed === undefined`, and `energyWeatherSeedForState` returned the derived hash `eae97afbdba18f90`. Consequently the settlement weather path uses a seed determined only by `{climate.regime.kind, field ids}`, **not by the run seed**. Probe of seeds 1/2/3 with an identical one-acre conversion returned identical revenue `121,776` cents and identical `solarMjSeasonTotal 5708.38`, even though live season solar differed (5,548.6 / 5,614.7 / 5,558.1 MJ). Settlement is therefore wired but pointed at the wrong seed: a high-radiation run and a low-radiation run settle the same electrons.
- The 40% floor means even a fully destroyed array still pays 480 dollars/acre; the "sunlight is cosmetic" risk is partly mitigated but the floor masks the bottom of the radiation range.
- There is no reminder/deadline for settlement in `buildObservation`; the only hint is the capped opportunity list, and `profit-opportunities.ts:321-325` mislabels the export opportunity's tool.

## How to fix

- Publish the authoritative run seed into `runConfig.weatherSeed` in `createRun` (or in `createSession`/`runTick` context) so `energyWeatherSeedForState` returns it; keep the derived hash only as a legacy fallback. Then settlement solar tracks the same seed the agent observes.
- Add a `settle_energy_contracts` deadline/ready signal to `buildObservation` when `energySites` contain an unsettled year.
- Fix the `sell_power_export` opportunity's `tool` id in `profit-opportunities.ts:321-325`.
