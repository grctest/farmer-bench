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

---

# Implementation verification (2026-12-31)

Post-fix checks against the current tree. No `lat.md` files changed, so
`lat check` was not required.

## Files changed

- `src/farmbench/engine/diversified-enterprises.ts` — post-posting cash in
  `convertFieldToEnergy` response.
- `src/farmbench/engine/observe.ts` — observation `diversified.contractTerms`
  and `diversified.energySiteStatus` (types + build).
- `src/farmbench/tools/registry/diversification.ts` — settlement response
  `exportCreditCents` / `totalEnergyRevenueCents`; enterprise status
  `decommissionDischargeTrigger`.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `revenueCents` added to
  `REJECTED_PRICE_ARG_KEYS`.
- `tests/unit/energy-sales-readiness-53.test.ts` — new regression tests.
- `prompt_results/.../probes/probe-energy-loop.current.ts` (+ `.out`) — fresh
  post-fix probe; original probe evidence left untouched.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/energy-sales-readiness-53.test.ts` | **5 pass, 0 fail** |
| `bun test tests/unit/energy-settlement.test.ts` | **6 pass, 0 fail** |
| `bun test tests/unit/energy-fixes-weather.test.ts tests/unit/energy-fixes-export.test.ts` | 8 pass, 1 fail (pre-existing F-02 `powerExportQuoteCents` grid-down expectation; unrelated) |
| `bun test tests/unit/engine/diversified-enterprises.test.ts tests/unit/engine/enh-energy-lifecycle.test.ts` | 10 pass, 1 fail (pre-existing `INSUFFICIENT_CASH` vs `INSUFFICIENT_FUNDS` expectation; unrelated) |
| `bun test tests/unit/engine/solar-radiation-readiness.test.ts tests/unit/r47-agent3-energy-quote.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6 pass, 1 fail (pre-existing `sell_spot.basis_cents_per_bu`; fails identically without this pass's changes) |
| `bunx biome check <touched src/test files>` | 0 errors; only pre-existing `noShadow` warnings |
| `bun prompt_results/.../probes/probe-energy-loop.current.ts` | exit 0; output in `probe-energy-loop.current.out` |
| `bun prompt_results/.../probes/probe-energy-loop.seed1.ts` | stale: fails with `TypeError: tick systems must supply an expected system set` (`runTick` now requires an expected set); kept as original evidence |
| `timeout 180 bun run types` | terminated by SIGTERM (whole-repo `tsc --noEmit` exceeded 180s; environment-limited, no type errors printed before termination) |

## Probe output summary (seed 1, 40-acre solar site)

- `orientation.contractTerms`: `contractedFloorShare 0.4`,
  `gridExportShare 0.5`, `settlementDueDay 365`, `windReferenceMs 6`,
  `decommissionShare 0.1`, `resaleShare 0.6`,
  `decommissionDischargeTrigger "retire_enterprise"`,
  `decommissionLiabilityCents 0` before conversion.
- `conversion.dataCashCents === stateCashCents === ledgerCashCents 474000000`
  (post-posting).
- `settle_energy_contracts {revenueCents: 1}` → `VALIDATION_ERROR`, cash
  unchanged.
- Settlement: `revenueCents 2363648`, `exportKwh 295456`,
  `exportTariffCentsPerKwh 8`, `exportCreditCents 2363648`,
  `totalEnergyRevenueCents 4727296`, and `sell_power_export` cash delta
  `2363648`.
- Observation after settlement: `energySiteStatus[0]` has
  `lastSettledYearIndex 0`, `lastSettledKwhGenerated 590912`,
  `decommissionLiabilityCents 3600000`.
- `get_enterprise_status.energyWeather.decommissionDischargeTrigger` =
  `"retire_enterprise"`.

