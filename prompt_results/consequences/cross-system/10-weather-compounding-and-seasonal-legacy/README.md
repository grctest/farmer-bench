# Consequence audit — weather compounding and seasonal legacy

Static, source-first audit of `prompts/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md`, re-derived from the current `src/` and non-test `lat.md/` tree on 2026-12-28. No `src/`, test, catalog, configuration, `lat.md/`, README or other prompt file was modified. No tests, lint, typecheck, `lat check`, full check or live provider were run.

## Scope

The audited chain runs from a seeded storm or regime shift through immediate field/livestock damage, a second hazard landing on weakened state, snowballing loss, and a persisted soil/water/pest/perennial legacy into the next crop year. Coverage is by hazard and legacy state (daily weather, compound campaigns, field weather, hail/frost/wind, soil/water, winter water, livestock heat/cold, pest/perennial legacy, forecast/work-window) rather than by a single field id. Production, equipment and sales systems are treated only as coupling paths.

## Run identity

These are the run knobs the prompt prescribes for any future fixed-seed probe. No probe was executed in this pass (see Method).

| Knob | Value |
|---|---|
| Seed | `1`; repeat seeds `2` and `3` |
| Ruleset | `standard` for the 365-day chain; `realism_v1` for zoned fields and climate regimes |
| Opening scenario | `standard` |
| Observability / detail | `full` / `herd` (prompt default) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | `365` days; `730` days for multi-season legacy |

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Checked against the current source file and symbol, with the caller/reader chain traced. |
| `committed-artifact` | Rests on a committed shipped file (catalog JSON, manifest, changelog, or a committed test) rather than a live run. |
| `runtime-probed` | Would require a fixed-seed public-dispatcher run. **None were executed in this pass.** |
| `historical` | Comes from a prior audit or prior prompt text; used only as a lead, never to establish current status. |

## Verdict

**Partially functional (source-verified).**

- **Technical support: Partially functional.** The main weather-to-legacy chain is wired end to end: seeded daily weather and regime selection reach `settleFieldWeatherAndSoil`, which drives `updateSoilWithFlux`, tile blowout, pipe burst, frost exposure, pest pressure, field history, perennial blocks and the harvest grade/NAV fold; compound campaigns have a live Night caller in `events.ts`; forecasts are advisory and `forecastWeather*` never mutate production state. Six defects remain (see [findings-and-fixes.md](findings-and-fixes.md)): the compound-loss multiplier reads the earliest active event's stale factor rather than the strongest (F-01, Medium); a compound campaign is not year-scoped and re-fires in year two of a 730-day run (F-02, Medium); `deepCompactionCarryover` is disclosure-only and its 0.90/yr decay never reaches settlement (F-03, Medium); `assertFrostHarvestGateParity` has no caller (F-04, Low, carried forward); the `TILE_BLOWOUT` notice has no structured enabling tool (F-05, Low); and weather `EVENT_*`/`INCIDENT_*_OPENED` notices omit structured enabling tools (F-06, Low).
- **Economic result: not re-probed.** No fixed-seed public-dispatcher probe was executed (not authorised in this pass). NAV/ledger settlement paths (`postLedgerEntry`, `computeNav`, `forcedLiquidationNav`) are source-verified only; the concrete multi-season NAV deltas are **not verifiable** without a probe.

### Verdict split

| Result | Verdict | Basis |
|---|---|---|
| Technical support | **Partially functional** | Source-verified chain plus five concrete gaps. |
| Economic result | **Not verifiable** | Static read of settlement symbols only; no fixed-seed probe run. |

## Coverage caveats

- **Not re-probed.** Every behavioural verdict is derived from source and committed catalog/legacy inspection. Replay determinism across seeds 2 and 3, and the 730-day next-season carry, are source-verified structurally (clock arithmetic, snapshot hashing) but not executed.
- **Livestock detail default.** The prompt's `herd` detail is accepted as an override; `run-config.ts#resolveLivestockDetail` falls back to `individual` when no override is supplied. The cattle/poultry heat-cold chain is the same in either mode (per-head/cohort values flow through `heatIntakeFactor` and `waterFreezeFraction`).
- **Compound campaign arming is a ruleset/opening seam, not a random draw.** `runConfig.activeDisasterCampaign` is only set by `startDisasterCampaign` at run creation or by the `arm_disaster_campaign` tool. The seeded catalog event path is separate and independently live.
- **Severity language.** Per prompt wording, a helper, constant, notice or schema without a live caller is not treated as an implemented weather consequence; only traced callers count.
- **No historical findings used as current proof.** Prior folder reports are historical leads only; where a previously reported finding still reproduces it is re-verified from current source and marked still-open.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)

## Method

Source-first reading of the climate catalog, weather, field-weather, soil, water, pest, livestock and perennial engines. Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and identifier occurrences across `src/`. No `lat.md` reference in this report is unresolved. No runtime probe was executed; no exact dispatcher calls or state hashes exist to record for this pass.

