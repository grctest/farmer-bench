# Stage 3 - Generation physics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is daily generation `capacityKw x performanceRatio x solarMj / 3.6`, derated by structure condition, persisted as whole kWh, priced in whole cents, and immune to a caller-supplied kWh figure?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `settle_energy_contracts` (`markets`, `M/A/E`), order 132 (`src/farmbench/tools/registry/diversification.ts:259`). |
| Exact schema | Schema-less entry; provider schema is the generated fallback narrowed by `mutationToolArgKeys` from the tool's description. No `kwh`, `solarMj`, `price` or `share` argument is described, so none is admitted as a canonical key. |
| Handler | `diversification.ts:267-296`: sums the season weather, derives the wind multiplier, calls `settleEnergyContracts` and reports `weatherSource: 'state'`. |
| Engine mutation | `energyKwhForDay` (`src/farmbench/engine/diversified-enterprises.ts:111-120`): refuses non-finite/negative inputs, returns `(capacityKw x performanceRatio x solarMj) / 3.6`. `energyCapacityFactor` (`:123-126`): `clamp(condition/100, 0, 1)`. |
| Settlement use | `settleEnergyContracts` (`:855`): `capacityKw` from the site (fallback catalog), `performanceRatio` from the site (fallback), `conditionFactor` from the structure condition, `resourceKwh = energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)` for solar, `kwhGenerated = round(resourceKwh x conditionFactor)` (`:894-906`). |
| Integer quantities | `Math.round` on kWh (`:906`), on export kWh (`:909`), and on every cents amount (`:928`). |
| Caller-proofing | The handler passes only weather totals; the settlement reads the meter profile from persisted state and the tariff from `catalogPowerPrices()`. The tool's `ignoredArgs` echo covers `priceCents`, `tariffCentsPerKwh`, `exportKwh` only on the export tool; `settle_energy_contracts` echoes nothing because it reads no args. |
| Persisted meter | `lastSettledKwhGenerated`, `lastSettledSolarMjTotal`, `lastSettledConditionFactor` on the site (`:994-999`), invariant-bounded (`invariants-extra.ts:282-295`). |
| Scheduler / Night | No Night caller - settlement is tool-driven only (see stage 5).
| Observation | `get_enterprise_status` reports per-site `conditionFactor`, `capacityKw`, `performanceRatio`; `get_power_status` reports the export quote.
| Ledger / NAV | On-farm contracted revenue posts `cash` debit / `other_income` credit with a per-site-year once key (`:938-959`); export kWh is credited to the meter (`:1008-1011`). |
| Exact source symbols | `energyKwhForDay`, `energyCapacityFactor`, `settleEnergyContracts`, `ENERGY_METER_PROFILES`. |

## Trace

1. The handler computes `seasonSolarMj` over exactly `ENERGY_SETTLEMENT_DAYS = 365` days from the regime-aware weather resolver (`diversification.ts:268-273`).
2. For each due site the engine reads capacity and PR from the persisted site record (written at conversion), so a caller cannot influence either.
3. Solar generation is one call to `energyKwhForDay` with the season total; the condition factor multiplies afterwards. The result is rounded to whole kWh.
4. The generated kWh is split: `exportKwh = round(kwh x 0.5)`, `contractedKwh = kwh - exportKwh`, so the two shares always sum to the metered total.
5. Contracted revenue is `max(floor, round(contractedKwh x buyPrice))`; the floor is the catalog contract's non-export allocation (`annualRevenue x 0.4 x 0.5`).

## Arithmetic check (source constants, anchor mean)

- 1 acre = 12 kW, PR 0.8; season solar at the Ames anchor mean = 365 x 15.3 = 5,584.5 MJ/m2.
- kWh = 12 x 0.8 x 5,584.5 / 3.6 = 14,892 kWh.
- Contracted 7,446 kWh x 8c = 59,568c; export 7,446 kWh x 8c = 59,568c; total ~119,136c/acre-yr.
- Floor = 120,000 x 0.4 x 0.5 = 24,000c/acre-yr.
- This is arithmetic, not a run: the realized season total varies by seed and cloud draw.

## What holds

- The formula and unit conversion match the design intent; the same helper is the only solar generation authority.
- Integer kWh and cents are used on the persisted path.
- The caller cannot supply a kWh value: generation is derived from state + weather, and the tool accepts no such argument.
- A zero/negative solar season yields zero kWh but still pays the floor (contracted guarantee, stage 5).

## Gaps

- `data.conditionFactor` in the settlement result reports `settlements[0]` only (`:1022`), so a multi-site farm sees one site's factor. Folded into EN-SOL-10 (Low).
- `lastSettledSolarMjTotal` is stamped on wind sites too even though wind never uses it (`:994`). Cosmetic; folded into EN-SOL-10.

## Finding links

EN-SOL-10 (Low).
