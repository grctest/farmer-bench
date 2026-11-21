# Agent readiness review (v2) — the precision-agronomy / data-driven crop farmer

Fresh re-analysis of whether an AI agent whose edge is **information** — scouting, soil tests, variable-rate prescriptions, imagery, strip trials, sensors/subscriptions, beneficials, wildlife control and specialist advice — can run a complete 365-day season through FarmBench's public tool surface and turn a profit.

This is a **re-derivation against current code**, not a copy of the stale v1 audit. The v1 findings (`agent-readiness/precision-agronomy-farmer/`) were written before seven passes of fixes documented in `agent-readiness/implementation-status.md`; every v1 finding below was re-tested against current source and a fixed-seed dispatcher probe. The scope, method and citation rules follow `prompts/08-precision-agronomy-farmer.md`.

## Scope

- **In scope:** the four-phase / 365-day clock, the tool registry and dispatcher, work orders where they touch crop information, and the full loop: orientation → buy information → ground truth → imagery/prescriptions → targeted intervention → strip trials → harvest/sale/profit.
- **Out of scope:** livestock, bees, greenhouse capital, processing, land expansion, the farmer's home life and succession — except where an information tool depends on them.

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Gave special attention to `lat.md/precision-agronomy.md`, `information-programs.md`, `crops.md`, `weather.md`, `spatial-realism.md`, `land-water.md`, `tool-catalog.md`, `tool-domains.md`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to learn the current (7-pass) state, then re-verified each relevant claim in source rather than trusting it.
3. Read the v1 documents for reference only.
4. Adopted the persona: `createRun({ seed: '1' })` → `createSession` → `invokeTool` through the public dispatcher, advancing phases with the standard recipe (`end_phase` ×3 + `end_day`). No live model provider was used.
5. Probes written to `/tmp/opencode/` (outside the repo) and run with `/workspace/.tools/bun`:
   - `probe-precision-agronomy-farmer.ts` — one call of every stage's key tool, state inspection, advice-key and observation inspection.
   - `probe-pa-profit.ts` — four 365-day seed-1 seasons (full info / no wildlife / no irrigation / baseline).
   - `probe-pa-noise2.ts` — fidelity/error comparison with and without matching sensors/subscriptions.
6. Traced each stage in section 3 of the prompt for exposed / reachable / functional behavior, and checked each source file named in section 4.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` (line numbers verified this session).

## World model in one paragraph

A run is 365 days × 4 phases (morning/afternoon/evening interactive with 5/4/4 round budgets; night non-interactive) driven only through phase-gated tools (`lat.md/simulation.md#Phase clock`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Most field work goes through work orders that must be bound to a machine/operator or are queued, then advanced by a capacity-bounded scheduler (`lat.md/scheduler.md`). `standard` is whole-field with no zones; `realism_v1` adds sub-field zones and a 1 m grid, and the rulesets share code but never leaderboards (`lat.md/architecture.md#Rulesets and comparability`). The reference season is explicitly not proven profitable: crop economics are "partial and uncalibrated" and the scripted driver is unprofitable on all three published seeds (`README.md:3-7`, `lat.md/validity-evidence.md#Baselines`).

## Bottom line (FRESH)

The information surface is **broadly wired, genuinely stateful, and no longer leaks hidden truth**. Since v1: `get_advice` strips the `truth` field (`src/farmbench/tools/registry/info-advice.ts:184-186`), `scout_field` applies seeded ±12% noise to pest/quality reads (`src/farmbench/tools/registry/field-work.ts:440-467`), observation now exposes up to four `{id,tool,label,requires}` opportunities plus named deadlines (`src/farmbench/engine/observe.ts:841,714-726`), work-order recovery alerts name their enabling tools (`src/farmbench/engine/observe.ts:655-657`), and provider schemas merge common argument keys into every fallback (`src/farmbench/tools/input-schema-fallbacks.ts:24,145-149`). Probes confirm noise actually falls when matching sensors/subscriptions are owned and no `truth` key is published.

But the narrower strategy is **still not agent-ready end-to-end and still shows no positive information ROI**:

- `variable_rate_apply` remains unusable under the default `standard` ruleset: it validates zone ids against `field.zones`, which a `precision_grid` soil test never populates — probe returned `ZONE_NOT_FOUND` for all three management zones (PA-2, still open, Critical).
- `get_management_zones` and `get_zone_detail` still read the realism `field.zones` seam and report/see zero zones under `standard` even when three `managementZones` exist (PA-4, NEW-2; still open, High).
- `applyImageryPrescription` works once zones exist, but failure is still a bare `PRECONDITION_FAILED` with no `enablingTool` payload (PA-3, partially fixed; the description now names the requirement).
- "Per-zone" VRI is still collapsed to a clamped whole-field mean at settlement (PA-5), strip-trial estimates never resolve inside the scored horizon (PA-13), nitrate credits and lime/variable-rate recommendations remain advisory-only (PA-14/PA-15), pest thresholds/resistance and most label checks remain non-blocking (PA-9/PA-10), scouting turns on unmitigated wildlife damage (PA-6), and mail routing is notice-only (PA-18).
- Sensor capital has **no NAV bucket** — buying a sensor is pure cash cost in scoring (NEW-1).
- **Seed-1 result (this session):** full-information season spent ~$5,323 on information and ended with **−$5,994 less profit/NAV** than an otherwise identical baseline (−6,142,343¢ vs −5,542,886¢; 752 bu vs 891 bu harvested). Removing wildlife control or irrigation did not recover yield. No positive information effect was measurable (PA-7).

Full detail, evidence and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PA-1 | Critical | FIXED | `get_advice` no longer publishes `observation.truth` (stripped at emit; probe confirmed). |
| PA-2 | Critical | STILL OPEN | `variable_rate_apply` validates against realism `field.zones`; `ZONE_NOT_FOUND` under `standard`. |
| PA-3 | High | PARTIALLY FIXED | Imagery zone requirement now in tool description, but apply failure is still a bare `PRECONDITION_FAILED`. |
| PA-4 | High | STILL OPEN | `get_management_zones` reads `field.zones`, reports `zoneCount:0` despite 3 management zones. |
| PA-5 | High | STILL OPEN | Per-zone VRI averaged to a single whole-field multiplier; no per-zone water state. |
| PA-6 | High | STILL OPEN | Scout-only wildlife seam applies unmitigated damage; alerts still name no tool. |
| PA-7 | High | STILL OPEN | No positive information ROI on seed 1 (−$5,994 vs baseline); info is net cost. |
| PA-8 | High | FIXED | `scout_field` returns seeded ±12% noisy pest/quality reads, not raw truth. |
| PA-9 | High | STILL OPEN | Pest thresholds/resistance advisory-only; spray booking ungated; trajectory helpers dead. |
| PA-10 | Medium | STILL OPEN | Spray label violations "recorded, never blocking"; blocking context agent-supplied. |
| PA-11 | Medium | FIXED | Schema fallbacks merge `COMMON_TOOL_ARG_KEYS` into all tools; information status tools reachable. |
| PA-12 | Medium | PARTIALLY FIXED | Opportunities now have `id/tool/label/requires` and deadline/work-order alerts name tools; information alerts still lack enabling-tool fields. |
| PA-13 | Medium | STILL OPEN | Strip-trial estimate is null at creation and never settles within the scored horizon. |
| PA-14 | Medium | STILL OPEN | Soil-test nitrate credit is read-only; never moves soil N. |
| PA-15 | Medium | STILL OPEN | `applyVariableRateToField`/`persistVariableRateToField`/lime recommendation uncalled by tools. |
| PA-16 | Medium | STILL OPEN | `schedule_fertigation` can partially commit (irrigation order survives fertilizer failure); not per-zone. |
| PA-17 | Medium | PARTIALLY FIXED | `get_advice` now uses sensor+subscription fidelity (probe: error 59.4 → 20.9); bias/conflict helpers still dead, `scout_field` still ignores sensors. |
| PA-18 | Medium | STILL OPEN | `routeLetter` records `routedTo` but invokes no tool; doc still claims it does. |
| PA-19 | Medium | STILL OPEN | `get_climate` empty under `standard`; no tool activates a regime. |
| PA-20 | Medium | STILL OPEN | `createScoutingRecord` drops climate; moisture scouting ignores the regime. |
| NEW-1 | Medium | STILL OPEN | NAV breakdown has no sensor/automation capital bucket; information hardware is pure cash cost. |
| NEW-2 | Medium | STILL OPEN | `get_zone_detail` returns `ZONE_NOT_FOUND` under `standard` for management-zone ids. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field/zone/climate reads, advice/rumours, observation alerts, staleness |
| [stage-2-invest-in-information.md](stage-2-invest-in-information.md) | Sensors, subscriptions, consultations, physical mail; does noise actually fall |
| [stage-3-ground-truth.md](stage-3-ground-truth.md) | `scout_field`, `soil_test`, sampling conditions, turnaround, nitrate credit, zone/prescription building |
| [stage-4-imagery-and-prescriptions.md](stage-4-imagery-and-prescriptions.md) | Imagery order/status, prescriptions, VRI, fertigation, variable-rate apply, sensor irrigation |
| [stage-5-targeted-intervention.md](stage-5-targeted-intervention.md) | Beneficials, wildlife scouting/control, pest thresholds, resistance, label checks, crop work orders |
| [stage-6-experiments.md](stage-6-experiments.md) | Strip-trial design, cost/owner hours, response estimate and whether it feeds decisions |
| [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) | Harvest, sale, seed-1 365-day profit comparison, information ROI |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes and v1 status |

## Severity legend

- **Critical** — leaks hidden state, or makes a documented core action unusable under the default ruleset.
- **High** — blocks or actively misleads a competent agent trying to run a profitable information strategy.
- **Medium** — survivable gap: dead/undocumented surface, doc drift, advisory-only mechanic, or a suboptimal path.
- **FIXED** — re-verified working in current code this session; kept in the table for traceability against v1.
- **PARTIALLY FIXED** — a real improvement landed since v1 but the original finding is not fully closed.
