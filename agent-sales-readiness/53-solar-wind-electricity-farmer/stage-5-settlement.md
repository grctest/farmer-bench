# Stage 5 — Settlement

`settleEnergyContracts` posts real cash and is genuinely generation-dependent for solar (with a 40% contracted floor), so the "flat regardless of weather" seam the prompt suspects is false in current code. The real defects are that settlement's weather seed is caller-controlled and hidden from the schema, that wind ignores weather, and that the metered total accumulates only up to the settlement day — all of which make the settled number steerable and hard to reproduce from observed weather.

## What works

- Real cash posting: settlement debits `cash` and credits `other_income` for the computed `revenueCents` and recomputes `finance.cashCents` from the ledger (`src/farmbench/engine/diversified-enterprises.ts:598-610,618-621`). No receivable is created — payment is immediate cash. Live production caller is the tool at `diversification.ts:130`.
- Generation dependence for solar: `resourceKwh = energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)` (`:576-580`, helper at `:98-107`), derated by `energyCapacityFactor(structure.condition)` (`:109-113,574-575`); revenue = `Math.max(floorCents, meteredCents)` with floor = 40% of annual revenue (`:581-592`). Direct seed-1 probe (40-acre solar, day 365, rich state) returned revenue 5,444,440 cents, kwhGenerated 680,555, conditionFactor 1 — above the 4,800,000-cent flat annual figure.
- Once-per-year guard is correct: sites with `lastSettledYearIndex === clock.yearIndex` are filtered out (`:550-552`), returning `ALREADY_SETTLED`; no sites returns `NO_ENERGY_SITES` with `enablingTool:'convert_field_to_energy'` (`:553-561`). Seed-1 probe confirmed `NO_ENERGY_SITES` before any conversion.
- Settlement records `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` on each site (`:626-642`) and reports them in `data` (`:647-655`), so the computation is auditable. Committed test `w8-environmental-readiness.test.ts:217-258` asserts a damaged structure settles for less and reports `conditionFactor 0.25`.

## What is broken or missing for an AI agent

- **F-02 — hidden, caller-supplied settlement seed.** The tool takes `seed = stringArgAny(args,'seed') || 'farmbench'` (`diversification.ts:114`) and uses it for every `weatherForRunDay` call (`:117-124`). The run seed is not in `RunConfigState` (`advanced-systems-state.ts:36-52`), and `seed` is absent from the provider-facing `settle_energy_contracts` schema (`input-schema-fallbacks.json` entry `['action']` + `COMMON_TOOL_ARG_KEYS`, which has no `seed`; `registry.ts:241` `additionalProperties:false`), though dispatch validation tolerates it (`registry.ts:295-303`). Probe: season solar 6380 MJ at seed `'1'` vs 5542 MJ at `'farmbench'` → solar revenue 5,444,440 vs 4,729,088 cents, a 715,352-cent (~13%) swing with identical state. Settled revenue can diverge from observed weather and can be steered by callers outside the provider schema.
- **F-07 — partial-year metering.** The tool passes `clock.day` as the day count (`diversification.ts:115-116`), so settling on day 100 meters only days 1–100; the 40% floor may then bind. There is no deferral advice or `daysMetred` warning.
- **F-04 — wind ignores weather.** Wind uses `capacityKw * performanceRatio * 8760` (`:576-579`); the probe returned 5,886,720 cents for 40 acres regardless of seed. [[lat.md/weather#Daily weather]]

## How to fix

- Thread the authoritative run seed into tool invocation context and have settlement read it (remove the caller `seed` argument entirely); add a regression test that `lastSettledSolarMjTotal` matches the observation's season solar under the run seed on a `--seed 1` dispatcher run.
- Add a `settle_after_day`/deferral hint and expose `daysMetred` in `get_enterprise_status`; consider metering the full crop year once a site is installed rather than only elapsed days.
- Integrate wind from seeded daily `windMs`, or document wind as flat-by-contract. [[lat.md/events-markets#Markets and prices]]

## Evidence

Source-verified: `diversified-enterprises.ts:98-113,550-655`; `diversification.ts:113-141`; `input-schema-fallbacks.json` (`settle_energy_contracts: ['action']`); `registry.ts:234-247,295-303`; `advanced-systems-state.ts:36-52`. Direct seed-1 probes: solar seed `'1'` = 5,444,440 cents / 680,555 kWh; solar `'farmbench'` = 4,729,088 cents / 591,136 kWh; wind = 5,886,720 cents / 735,840 kWh; `NO_ENERGY_SITES` before conversion. Wiki: [[lat.md/weather#Daily weather]], [[lat.md/events-markets#Markets and prices]].
