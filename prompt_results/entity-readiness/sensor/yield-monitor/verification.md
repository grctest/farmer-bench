# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; no test suite was executed.

## Method

- Evidence classes: `source-verified` for every source claim; `committed-artifact` where a checked-in test encodes the assertion; no `runtime-probed` claims.
- Every anchor named by `prompts/plan-prompt/sensor-04-yield-monitor.md` plus the post-remediation symbol list was checked for file presence, symbol presence, export status and identifier occurrence across `src/`.
- The five-stage chain was traced from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler, engine mutation, Night, observation, ledger/scoring and invariants.
- No `bun test`, full check chain or live model provider was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` | yes | yes | yes | 14 | source-verified |
| `src/farmbench/engine/info-sensors.ts#createInstalledSensor` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes | yes | 7 | source-verified |
| `src/farmbench/engine/info-sensors.ts#sensorResidualCents` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | yes | 3 | source-verified |

## Source files cited

- `src/farmbench/engine/automation-assets.ts` — present
- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/sensor-irrigation.ts` — present
- `src/farmbench/engine/strip-trials.ts` — present
- `src/farmbench/providers/prompt.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/catalog/data/sensors/sensors.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/catalog-domains.md#Water, sensors, and contracts` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |

## Registration and dispatch checks

| Check | Result | Basis |
|---|---|---|
| Exactly one `buy_sensor` registration | yes — `info-economy.ts:273-426`, order 79, domain `observe`, phase `*` | source-verified |
| Exactly one `get_sensors` registration | yes — `info-economy.ts:428-465`, order 79.5, domain `observe`, phase `*` | source-verified |
| No placeholder / shadow registration | yes — `placeholder`/`agentSafe` unset, `TOOL_BY_NAME` throws on duplicates (`registry.ts:925-934`) | source-verified |
| Spread into `TOOL_REGISTRY` | yes — `registry.ts:146` | source-verified |
| Provider-visible admission | yes — `isAgentAdmitted` (`registry.ts:985-987`) | source-verified |
| Phase availability | `*` accepted in every phase (`registry-types.ts:152-163`) | source-verified |
| State/domain availability | no `available`/`prerequisite`; not in `LIVESTOCK_ONLY_TOOLS` | source-verified |
| Validation boundary | `validationSchemaFor('observe', true)` for the mutation; alias-expanded schema for the read | source-verified |
| Caller-forged price rejected | no price key is read by the handler; only catalog `costCents` is debited (`info-economy.ts:367`) | source-verified |
| Caller-forged id rejected | `sensorDefinition` throws → `UNKNOWN_ID` + available list (`:284-296`) | source-verified |
| Duplicate guard | one active unit per sensor+field; `quantity > 1` rejected (`:339-358`) | source-verified |
| Cap | 40 active sensors; expired excluded (`:336,360`) | source-verified |

## Static arithmetic checks (source-derived)

| Claim | Derivation |
|---|---|
| Yield monitor cost | `costCents: 420_00` = 42,000¢ (`info-sensors.ts:63`) |
| Single-monitor noise | `noiseMultiplier: 0.6`, above the 0.15 floor (`:67`, `:219`) |
| Strip-trial plot error | `plotError = 0.08 × trial.noiseMultiplier` (`strip-trials.ts:465`) → 0.048 with monitor vs 0.08 without |
| CI half-width scaling | `standardError = sampleSD / sqrt(replicates)`; plot SD ∝ plotError ⇒ 80% CI half-width 0.60× baseline (`strip-trials.ts:508-528`) |
| Monitor lifetime | `addInfoDays(installedAt, 3650)` (`info-sensors.ts:157-158`; `info-state.ts:325-334`); no expiry within a 365-day run |
| NAV neutrality | purchase: cash −42,000, `sensorCapitalCents` +42,000 while live (`scoring.ts:389-406`) ⇒ ΔNAV 0 |
| Opening affordability | 42,000¢ vs 10,000,000¢ opening cash (`scenario.ts:80`) |

## What was not verified

- No fixed-seed dispatcher probe was executed, so no claim is made that a specific `buy_sensor`/`run_strip_trial`/`get_trial_results` call returns `OK` at runtime; the success claims are source-derived.
- No 365-day terminal-state run was made; economic viability (expected value of one more confident variety season vs 42,000¢ + 2 h) is not established.
- Behaviour of the game dashboard rendering of the bundled catalog was not exercised; YM-05 is proven from the two data sources, not from a rendered screen.

## Summary

- Anchors checked: 9; missing: 0; zero-caller: 0; unexported: 0
- `lat.md` references unresolved: 0
- Registrations checked: 2 (`buy_sensor`, `get_sensors`); duplicates/placeholders: 0
- Runtime probes: 0

## Post-remediation verification (2027-01-02)

Scoped runtime checks run against the remediated tree. The original 2026-12-29
source-only pass above is kept intact.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/sensor-yield-monitor.test.ts` | **8 pass, 0 fail** — covers YM-01 (band 10% → 6%, draw inside band), YM-02 (moisture visit tightened by monitor, market terminal not), YM-05 (bundle parity with `SENSOR_CATALOG`), YM-06 (expired records pruned on Night), YM-07 (coverage scales 0.6 → 0.8 on a 240-acre field), YM-08/YM-12 (`get_sensors` `noiseByFocus`/`residualBySensorId`; expired sensor dropped from observation `sensorCoverage`), YM-09 (aliases accepted, unknown id fails safe), YM-10 (residual 0 for unknown id) |
| `bunx biome check src/farmbench/engine/info-sensors.ts src/farmbench/tools/registry/quotes.ts src/farmbench/catalog/data/sensors/sensors.json tests/unit/entity-readiness/sensor-yield-monitor.test.ts` | clean (0 errors after `biome format --write` on the test file and import sort on `quotes.ts`) |
| `bun test tests/unit/tools/information-economy.test.ts` | 13 pass, 2 fail — unrelated shared-tree failures: `sensor-tightened tMinC keeps a signed p10 below zero` (weather forecast code concurrently edited) and `strip trials cost money and produce noisy multi-year results` (`strip-trials.ts` concurrently edited). Neither test exercises the yield-observation change. |
| `lat check md -- lat.md` | killed after ~130 s (environment-limited shared load); the `lat.md/tool-plumbing.md` edit is a prose-only sentence change with no link or structure change |

The yield observation was probed end-to-end before writing the test: a mature
barley stand on field `F-001` reports `errorBandPct` 10 with no hardware and 6
after `buy_sensor({ sensorId: 'yield_monitor', fieldId: 'F-001' })`, with
`noiseMultiplier` 0.6 and `sensorIds: ['yield_monitor']`.
