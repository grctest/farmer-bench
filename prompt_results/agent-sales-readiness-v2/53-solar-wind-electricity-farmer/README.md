# The solar-wind-electricity farmer — agentic readiness audit (v2)

This original v2 audit asks whether an agent can convert a field to solar/wind capacity, watch daily weather, settle energy contracts, and track capital payback, decommission liability and grid-export credit through the public 365-day tool surface. The v1 premise — a flat annual contract behind a weather reading — is tested directly against current source. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and non-test docs: [[lat.md/enterprise-economics#Diversified enterprises]], [[lat.md/land-water#Farm utilities]], [[lat.md/weather#Daily weather]], plus core [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Determinism]]. Test/cache, `plans/` and `deferred/` docs were excluded.
- Traced every section-4 symbol to definition and all callers in `src/` and `tests/`: `ENERGY_ECONOMICS`, `convertFieldToEnergy`, `settleEnergyContracts`, `diversificationToolEntries`, `dailyWeather`, plus the metered-generation helpers, weather-seed derivation, export-meter seam, decommission posting, schema fallbacks and the committed mechanic scenario.
- The fixed-seed probe could not be reproduced (EIO on `bun`/`cli.ts`); no result was fabricated. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`; the limitation is F-10.

## Verdict

**Partially ready.** The suspected v1 "flat contract, advisory weather" seam is false in current source: settlement is metered from seeded daily solar radiation and a wind multiplier, capital is staged down to one acre so seed-1 affordability is no longer a hard block, caller prices do not exist, and decommission cash is paid on divestiture. The most important remaining gap is that **`energyWeatherSeedForState` reads `runConfig.weatherSeed`, which no runner or scenario ever writes**, so metered revenue falls back to a seed-independent climate/field hash and cannot vary with the run seed; additionally no committed scenario exercises conversion or energy settlement.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Energy terms are in `get_enterprise_status`; the energy opportunity is hidden at 0 relevance on a fresh farm. |
| 2. Weather signal | [stage-2-weather-signal.md](stage-2-weather-signal.md) | Daily radiation and wind are real and consumed by settlement, but the weather seed is never bound to the run seed. |
| 3. Conversion | [stage-3-conversion.md](stage-3-conversion.md) | Real state mutation, staged to 1 acre so seed-1 cash can afford solar. |
| 4. Economics | [stage-4-economics.md](stage-4-economics.md) | Capital/revenue/floor/commission constants are live; docs still describe a flat contract. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Metered solar/wind cash posting with condition derate and export-meter credit; partial-year metering is silent. |
| 6. Tools | [stage-6-tools.md](stage-6-tools.md) | Tools registered and schema-exposed; no energy price arg exists to spoof. |
| 7. Liability | [stage-7-liability.md](stage-7-liability.md) | Decommission payable is paid in cash on divestiture; ordinary end-of-life is still book-only. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No energy driver; the biogas scenario does not convert a field or settle energy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:74-82`): solar 900,000c capital / 120,000c annual revenue per acre; wind 1,400,000c / 160,000c. Meter profiles at `:84-93`; price 8c/kWh and 40% floor at `:95-97`; `ENERGY_MIN_STAGE_ACRES = 1` (`:261`); export share 0.5 (`:264`). [[lat.md/enterprise-economics#Diversified enterprises]]
- `convertFieldToEnergy` (`:509-659`) charges `acres × capitalCentsPerAcre`, posts equipment/cash and decommission liability, writes `field.energyUse`, appends a structure and an `EnergySite`. `energyConversionQuote` (`:156-195`) exposes `affordable`, `cashCents` and `maxLineCents`, and the rejection carries `enablingTool: 'borrow_operating_line'` (`:539-552`).
- `settleEnergyContracts` (`:687-824`) meters solar via `energyKwhForDay` (`:99-109`), wind via `capacityKw × performanceRatio × 8760 × windMultiplier` (`:729-732`), derates by structure condition (`:111-115,728`), pays `max(floor, metered)` to cash (`:734-764`) and credits 50% of kWh to the export meter (`:744,766-811`).
- The tool layer derives weather from state, not caller args: `settle_energy_contracts` invokes `energyWeatherSeedForState(state)` (`src/farmbench/tools/registry/diversification.ts:126`), which reads `state.runConfig?.weatherSeed` and otherwise hashes climate regime + field ids (`src/farmbench/engine/diversified-enterprises.ts:117-129`). **No assignment to `weatherSeed` exists anywhere in `src/`.** [[lat.md/simulation#Determinism]]
- `diversificationToolEntries` (`diversification.ts:38`) is spread into the registry at `src/farmbench/tools/registry.ts:172`; conversion/settlement tools are orders 131/132 (`:78-166`). `acres` is reachable because `COMMON_TOOL_ARG_KEYS` includes it (`src/farmbench/tools/input-schema-fallbacks.ts:346-477`). [[lat.md/tool-domains#Schema fallbacks]]
- `retire_enterprise target='energy'` now pays the decommission payable from cash (`diversification.ts:427-499`); no ordinary end-of-life cash debit exists.
- `docs/reference/scripted-year-baseline.json` mechanic scenario `energy_biogas_ecosystem_credits` calls `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue` — no energy conversion or settlement; top-level seed-1 profit is −470,673 cents.

## Verdict details and probe

The single fixed-seed probe attempt failed with `EIO reading ".../src/farmbench/cli.ts"` and `Input/output error` on the Bun binary; further attempts were not reproducible. No runtime number is claimed from a probe; the committed baseline is used as reproducibility evidence only.
