# Verification

Verification pass on 2026-12-29 against the current `src/`, `lat.md/` and
`README.md` tree, with a fixed-seed `--seed 1` dispatcher probe.

## Evidence classes

- `source-verified` — file + symbol resolved and a live caller/registration chain
  traced in `src/`.
- `runtime-probed` — executed via the public dispatcher with seed `1`; see
  `probes/probe-energy-loop.seed1.ts` and `.out`.
- `docs-cited` — design text in `lat.md/`.

## Prompt anchors (section 4)

| Anchor | Resolved | Live caller chain | Evidence |
|---|---|---|---|
| `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` | yes | `energyConversionQuote` → `convertFieldToEnergy` / `observe.ts:6391` / `get_enterprise_status` | `source-verified` + `runtime-probed` |
| `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` | yes | `diversification.ts:218` `convert_field_to_energy` | `source-verified` + `runtime-probed` |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | `diversification.ts:289` `settle_energy_contracts`; `systems.ts:180` year-end pass | `source-verified` + `runtime-probed` |
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | spread into `tools/registry.ts:196` | `source-verified` + `runtime-probed` |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | `weatherForRunDay` → `regimeWeatherForDay` and `settleEnergyAtYearEndNight` | `source-verified` + `runtime-probed` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `get_observation` tool | `source-verified` + `runtime-probed` |
| `src/farmbench/tools/input-schema-fallbacks.*` | yes | dispatcher validation + `REJECTED_PRICE_ARG_KEYS` | `source-verified` + `runtime-probed` |

## Docs cited

- `lat.md/enterprise-economics.md` (Diversified enterprises, Energy lifecycle,
  Final energy settlement guards) — resolved.
- `lat.md/land-water.md#Farm utilities` — resolved.
- `lat.md/weather.md` — resolved.
- `README.md` — resolved.

## Probes executed

| Probe | Command | Result |
|---|---|---|
| `probes/probe-energy-loop.seed1.ts` | `bun prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer/probes/probe-energy-loop.seed1.ts` | exit 0, output captured in `.out` |

Probe coverage: orientation, 365-day solar/wind variation, conversion, replay,
contract terms, early-settlement refusal, day-365 settlement, price rejection,
export meter, seed-1 vs seed-2 weather divergence, automatic year-end Night
settlement, decommission cash discharge.

## Not exercised

- Full 1,460-tick 365-day simulation (operational cap; the year-end Night path
  was exercised directly at the day-365 Night state).
- Live model provider runs (not authorized; not needed for this audit).
- Biogas, net metering and crop agronomy (out of the prompt's lens except where
  the energy sale touches them).

## Source stability

No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
Only this report folder was written.

