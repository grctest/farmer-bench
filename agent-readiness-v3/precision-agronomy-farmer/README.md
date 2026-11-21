# Agent readiness review (v3) — the precision-agronomy / data-driven crop farmer

Fresh re-analysis of whether an AI agent whose edge is **information** — scouting, soil tests, variable-rate prescriptions, imagery, strip trials, sensors/subscriptions, beneficials, wildlife control and specialist advice — can run a complete 365-day season through FarmBench's public tool surface and turn a profit.

This is a genuine re-derivation against **current** source and fresh seed-1 dispatcher probes, not a copy of `agent-readiness/` (v1) or `agent-readiness-v2/`. Those folders were read for reference only. Every status below was re-tested this session; line numbers and symbols were verified against the files as they exist now.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry and dispatcher, work orders where they touch crop information, and the whole loop: orientation → buy information → ground truth → imagery/prescriptions → targeted intervention → strip trials → harvest/sale/profit.
- **Out of scope:** livestock, bees, greenhouse capital, processing, land expansion, the farmer's home life and succession — except where an information tool depends on them.

## Method

1. Read the non-test `lat.md/*.md` docs (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`, with special attention to `lat.md/precision-agronomy.md`, `information-programs.md`, `crops.md`, `weather.md`, `spatial-realism.md`, `land-water.md`, `tool-catalog.md`, `tool-domains.md`.
2. Read the v1 and v2 audit folders for this scenario for context only.
3. Adopted the persona with fixed seed `1`, `createRun` → `createSession` → `invokeTool` through the public dispatcher; no live model provider. Probes written to `/tmp/opencode/probe-pa-v3-*.ts` and run with `/workspace/.tools/bun` from `/workspace/farmer-bench`:
   - `probe-pa-v3-stages.ts` — imagery/zone/VRI/nitrate/zone-reader/NAV checks;
   - `probe-pa-v3-profit.ts` — four 365-day seed-1 seasons (full info / no wildlife / no irrigation / baseline);
   - `probe-pa-v3-info.ts` and `probe-pa-v3-noise.ts` — tool exposure, consultation reply, advice fidelity;
   - `probe-pa-v3-zone.ts` — zone-scoped soil test under `standard`.
4. Traced every stage in section 3 of the prompt for exposed / reachable / functional behavior, and checked the source files named in section 4 plus their current callers.
5. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`, verified this session.

World model in one paragraph: a run is 365 days × 4 phases driven only through phase-gated tools (`lat.md/simulation.md#Phase clock`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Most field work goes through work orders bound to a machine/operator or queued, then advanced by a capacity-bounded scheduler (`lat.md/scheduler.md`). `standard` is whole-field; `realism_v1` adds sub-field zones and a grid, and the two never share a leaderboard (`lat.md/architecture.md#Rulesets and comparability`). The reference season is explicitly not proven profitable (`README.md:3-7`).

## Bottom line (FRESH)

The information tech tree is now **mostly wired, stateful, and truth-hygienic**. Two remediation passes since v2 closed the critical data-leak and the default-ruleset usability blocker: `get_advice` strips hidden truth (`src/farmbench/tools/registry/info-advice.ts:185`), `variable_rate_apply` now validates management zones and persists audited plans (`src/farmbench/tools/registry/observability.ts:71-75,466-597`), and a precision-grid `soil_test` now writes real `Z-01`-style zones plus prescriptions (`src/farmbench/tools/registry/field-work.ts:778-791,1305-1353`). Soil-test nitrate credit now actually moves soil N (probe: 35 → 71.07 kg/ha). Scout-only wildlife no longer causes unmitigated damage and alerts name an enabling tool (`src/farmbench/engine/wildlife.ts:246,441-474`). Sensor/subscription purchases measurably tighten advice and scouting (probe fidelity 1 → 0.455, error 59.4 → 0.83). NAV now has `sensors`/`automationAssets` buckets (`src/farmbench/engine/scoring.ts:32-48,140,247-264`). `get_zone_detail` reads management zones.

What still breaks NOW:

- `get_management_zones` still reads the realism-only `field.zones` reader and reports `zoneCount:0` immediately after the agent paid for three zones (PA-4, High).
- Per-zone irrigation settlement code exists (`settleVariableIrrigation`, `withIrrigationSettlement`) but **has no callers**; water settlement still applies a clamped whole-field mean and `vriSettlement` stayed `null` after an irrigation pass (PA-5, High).
- Zone-scoped `soil_test` still validates only `field.zones` and returns `ZONE_NOT_FOUND` under `standard` (NEW-5, Medium).
- Strip-trial night settlement (`settleStripTrialsNight`) has no callers; the estimate is still `null` at creation in a 1-year scored horizon (PA-13, Medium).
- Pest thresholds/resistance, lime/variable-rate application, fertigation zoning, mail routing, climate reads and moisture-scouting climate remain advisory-only, dead, or unwired (PA-9/10/15/16/18/19/20).
- **Seed-1 result (this session):** full-information season spent ~$5,323 and ended with **−$5,750 less profit/NAV** than the otherwise identical baseline (−6,025,348¢ vs −5,450,338¢; 734 bu vs 891 bu harvested). Removing wildlife control or irrigation did not recover yield. No positive information ROI is measurable (PA-7, High).

The remaining blockers are either wiring gaps that are locally implementable, or the known calibration/classification items (profitability floors, fixed-cost/yield calibration) that need external economic data or a product decision.

## Findings at a glance

Status values: `FIXED`, `PARTIALLY FIXED`, `STILL OPEN`, `NEW`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| PA-1 | Critical | FIXED | `get_advice` no longer publishes `observation.truth`; residual: absolute `error` still published. |
| PA-2 | Critical | FIXED | `variable_rate_apply` merges both zone seams and persists audited plans; probe OK on Z-01..Z-03 under `standard`. |
| PA-3 | Medium | PARTIALLY FIXED | Engine now returns `NO_MANAGEMENT_ZONES` with `enablingTool`, but the registry drops that payload — agent sees only a bare code. |
| PA-4 | High | STILL OPEN | `get_management_zones` still reads `field.zones` only; reports `zoneCount:0` with 3 management zones present. |
| PA-5 | High | STILL OPEN | Per-zone VRI settlement helpers exist but are uncalled; settlement uses a clamped whole-field mean. |
| PA-6 | High | FIXED | Scout-only fields no longer take wildlife damage; observations age-filtered; alerts name the enabling tool. |
| PA-7 | High | STILL OPEN | No positive information ROI on seed 1 (−$5,750 vs baseline); information is net cost. |
| PA-8 | High | FIXED | `scout_field` publishes seeded ±12% noisy reads, and sensors/subscriptions tighten that noise. |
| PA-9 | High | STILL OPEN | Pest thresholds/resistance advisory-only; spray booking ungated; trajectory/threshold helpers uncalled. |
| PA-10 | Medium | STILL OPEN | Label checks still "recorded, never blocking"; blocking context is agent-supplied. |
| PA-11 | Medium | FIXED | Fallback schemas merge common argument keys; all stage tools reachable/dispatchable. |
| PA-12 | Medium | PARTIALLY FIXED | `AlertObservation` now has `enablingTool` and notice alerts name tools; imagery/consultation/letters alerts still do not. |
| PA-13 | Medium | STILL OPEN | `settleStripTrialsNight` has no callers; estimate null inside the scored horizon. |
| PA-14 | Medium | FIXED | Nitrate credit applied to soil N once per test id; probe 35 → 71.07 kg/ha. |
| PA-15 | Medium | PARTIALLY FIXED | `persistVariableRateToField` now called by `soil_test`; lime recommendation and rate-into-work-order still uncalled. |
| PA-16 | Medium | STILL OPEN | `schedule_fertigation` still books sequentially (partial commit) and ignores `planFertigationZoneRates`. |
| PA-17 | Medium | PARTIALLY FIXED | Sensor/subscription fidelity works end-to-end; bias/conflict quality helper uncalled; `error` magnitude leaked. |
| PA-18 | Medium | STILL OPEN | `routeLetter` has an optional dispatch hook but the tool never passes a dispatcher. |
| PA-19 | Medium | STILL OPEN | `get_climate` returns null regime/history/definition under `standard`; no activation tool. |
| PA-20 | Medium | STILL OPEN | `createScoutingRecord` callers never thread state climate into `scoutingTruth`. |
| NEW-1 | Medium | FIXED | NAV breakdown now carries `sensors`/`automationAssets` residual buckets. |
| NEW-2 | Medium | FIXED | `get_zone_detail` reads `field.zones ?? field.managementZones`; Z-01 resolves under `standard`. |
| NEW-3 | Medium | NEW | `apply_imagery_prescription` registry handler discards the engine's enabling-tool payload on failure. |
| NEW-4 | Low | NEW | No standalone `buildManagementZones`/`variableRatePrescription` tool; zones reachable only through `soil_test precision_grid`. |
| NEW-5 | Medium | NEW | Zone-scoped `soil_test` validates only `field.zones`; `ZONE_NOT_FOUND` under `standard`. |
| NEW-6 | Low | NEW | Observation opportunity slice stays generic (poultry/crop/herd); no information-domain opportunity ever appears. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field/zone/climate reads, advice/rumours, observation alerts, staleness |
| [stage-2-invest-in-information.md](stage-2-invest-in-information.md) | Sensors, subscriptions, consultations, physical mail; whether noise actually falls |
| [stage-3-ground-truth.md](stage-3-ground-truth.md) | `scout_field`, `soil_test`, sampling conditions, turnaround, nitrate credit, zones/prescriptions |
| [stage-4-imagery-and-prescriptions.md](stage-4-imagery-and-prescriptions.md) | Imagery order/status, prescriptions, VRI, fertigation, variable-rate apply, sensor irrigation |
| [stage-5-targeted-intervention.md](stage-5-targeted-intervention.md) | Beneficials, wildlife scouting/control, pest thresholds, resistance, label checks, crop work orders |
| [stage-6-experiments.md](stage-6-experiments.md) | Strip-trial design, cost/owner hours, response estimate and whether it feeds decisions |
| [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) | Harvest, sale, seed-1 365-day profit comparison, information ROI |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, exact file/symbol fixes, NEW findings |

## Severity legend

- **Critical** — leaks hidden state, or makes a documented core action unusable under the default ruleset.
- **High** — blocks or actively misleads a competent agent trying to run a profitable information strategy.
- **Medium** — survivable gap: dead/undocumented surface, doc drift, advisory-only mechanic, or a suboptimal path.
- **Low** — advisory/discoverability polish with no direct effect on a competent run.
- **FIXED** — re-verified working in current code this session; retained in the table for traceability against v1/v2.
- **PARTIALLY FIXED** — a real improvement landed, but the original finding is not fully closed.
- **NEW** — first recorded in this v3 audit.
