# Precision-agronomy / data-driven crop farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent whose edge is **information** — scouting, soil tests, variable-rate prescriptions, imagery, strip trials, sensors/subscriptions, beneficials, wildlife control and specialist advice — can run a complete 365-day season through FarmBench's public tool surface and show a profit. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: four-phase/365-day clock, public tool registry and dispatcher, work orders where they touch crop information, and the full loop orientation → information investment → ground truth → imagery/prescriptions → targeted intervention → strip trials → sale/profit (`prompts/08-precision-agronomy-farmer.md` §3).
- Out of scope: livestock, bees, greenhouse capital, processing, land expansion, home life and succession, except where an information tool depends on them.

## Method

1. Read `prompts/08-precision-agronomy-farmer.md` in full; read `agent-readiness-v3/precision-agronomy-farmer/` (README + findings + stage docs) and consulted v1/v2 for reference; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 sweep, V3 remediation, persona sections) to learn which v3 findings were fixed after v3.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding and confirmed the current symbol/line. Citations use `src/<path>:<line>` or `src/<path>#<symbol>`; every cited symbol was confirmed present in the current file.
3. Ran **one light fixed-seed probe** (`./node_modules/.bin/bun /tmp/opencode/v4-light-probe.ts`, `createRun({seed:'1'})` → `createSession` → `invokeTool`) that checked tool registration (`listTools`) and called three read tools. Full-season profit probes were not re-run (comparatively expensive); all other findings are **source-verified, runtime not re-probed** and no probe result is fabricated.
4. Consulted `scripts/check-reference-year.ts` and `docs/reference/scripted-year-baseline.json` to resolve the cross-persona profitability finding.

## Fresh bottom line

The information stack is now **substantially wired and truth-hygienic**, and several v3 blockers were closed by the post-v3 remediation pass. Confirmed **FIXED**: `get_management_zones` now reads the management-zone seam (`src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool:1629`); per-zone VRI settlement is now called from irrigation (`src/farmbench/engine/water-rights.ts:1000,1074`, `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation:99`); strip-trial night settlement is wired (`src/farmbench/engine/finance-system.ts:142`); mail routing now builds a dispatcher (`src/farmbench/tools/registry/letters.ts:26,141`); advice-quality multiplier is live (`src/farmbench/tools/registry/info-advice.ts:182`); and the benchmark now honestly flags 2/3 seeds profitable with seed 1 unprofitable (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` is only the published-flag threshold; `scripts/check-reference-year.ts:13,40-49` verifies flags bidirectionally against recomputed profit; `docs/reference/scripted-year-baseline.json` records −478,835 / +945,707 / +1,469,650 cents). A soil-test-based `soil_test` opportunity lever now exists (`src/farmbench/engine/profit-opportunities.ts:96`) and the observation slice widened to 8 (`src/farmbench/engine/observe.ts:10`), partly closing NEW-6.

Genuinely **still-open** and re-confirmed: `get_management_zones` engine-side fix is real but the imagery tool still discards failure payloads (PA-3/NEW-3, `src/farmbench/tools/registry/imagery.ts:49,67`); zone-scoped `soil_test` still validates only `field.zones` (NEW-5, `field-work.ts:735`); `schedule_fertigation` still ignores `planFertigationZoneRates` (PA-16, no callers); lime recommendation is still not a tool default (PA-15); `get_climate` still returns null under standard with no activation tool (PA-19, probe confirmed); scouting still ignores climate (PA-20); and no standalone zone/prescription authoring tool exists (NEW-4, probe confirmed). The published whole-farm flags are now verified bidirectionally (seed 1 unprofitable), but no persona-specific information ROI band exists and a persona-pure information ROI was **not re-probed**.

Verdict: information products are live, stateful and mostly wired; the remaining blockers are locally implementable wiring/discoverability gaps plus the still-external fixed-cost/yield calibration. No REGRESSED defects were found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PA-1 | Critical | FIXED | `get_advice` no longer publishes `observation.truth`. |
| PA-2 | Critical | FIXED | `variable_rate_apply` usable under `standard`, merges both zone seams. |
| PA-3 | Medium | still-open | Imagery tool still drops engine `NO_MANAGEMENT_ZONES` enabling payload. |
| PA-4 | High | FIXED | `get_management_zones` now reads the management-zone seam. |
| PA-5 | High | FIXED | Per-zone VRI settlement now called from irrigation completion. |
| PA-6 | High | FIXED | Scout-only wildlife damage removed; alerts name enabling tools. |
| PA-7 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable) and no persona-specific information ROI band. |
| PA-8 | High | FIXED | `scout_field` publishes seeded noisy reads; sensors tighten them. |
| PA-9 | High | FIXED | Spray booking now gated on fresh scout threshold, crop consult and resistance. |
| PA-10 | Medium | PARTIAL | Legal-mirror label cuts block from state; non-legal cuts remain BOOK-only by design. |
| PA-11 | Medium | FIXED | Fallback schemas expose real handler argument keys. |
| PA-12 | Medium | PARTIAL | Imagery pre-expiry + mail alerts name tools; consultation alerts still nameless. |
| PA-13 | Medium | FIXED | `settleStripTrialsNight` now called at night settlement. |
| PA-14 | Medium | FIXED | Nitrate credit applied to soil N once per test. |
| PA-15 | Medium | still-open | Zonal rates partly consumed; lime recommendation not a tool default. |
| PA-16 | Medium | still-open | `planFertigationZoneRates` still has no callers; fertigation partial commit. |
| PA-17 | Medium | FIXED | Advice-quality multiplier now live; residual: `error` magnitude still published. |
| PA-18 | Medium | FIXED | Mail routing now builds a dispatcher and invokes routed tools. |
| PA-19 | Medium | still-open | `get_climate` still empty under `standard`, no activation tool (probe). |
| PA-20 | Medium | still-open | `createScoutingRecord` caller still omits `state.climate`. |
| NEW-1 | Medium | FIXED | NAV carries `sensors`/`automationAssets` buckets. |
| NEW-2 | Medium | FIXED | `get_zone_detail` reads both zone seams. |
| NEW-3 | Medium | still-open | Imagery registry drops enabling-tool payload. |
| NEW-4 | Low | still-open | No standalone zone/prescription authoring tool (probe). |
| NEW-5 | Medium | still-open | Zone-scoped `soil_test` validates only `field.zones`. |
| NEW-6 | Low | PARTIAL | `soil_test` lever added and slice widened to 8; no full info-domain rotation. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field/zone/climate reads, advice, alerts, staleness |
| [stage-2-invest-in-information.md](stage-2-invest-in-information.md) | Sensors, subscriptions, consultations, mail; does noise fall |
| [stage-3-ground-truth.md](stage-3-ground-truth.md) | Scout/soil test, sampling, nitrate credit, zones/prescriptions |
| [stage-4-imagery-and-prescriptions.md](stage-4-imagery-and-prescriptions.md) | Imagery, prescriptions, VRI, fertigation, variable-rate apply |
| [stage-5-targeted-intervention.md](stage-5-targeted-intervention.md) | Beneficials, wildlife, pest thresholds, labels, crop work orders |
| [stage-6-experiments.md](stage-6-experiments.md) | Strip trials: design, cost, response estimate, settlement |
| [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) | Harvest/sale, published reference flags, information ROI |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — leaks hidden state or makes a core documented action unusable under `standard`.
- **High** — blocks or misleads a competent agent running a profitable information strategy.
- **Medium** — survivable gap: dead/undocumented surface, advisory-only mechanic, doc drift.
- **Low** — discoverability polish with little practical impact.
- Status: **FIXED** verified closed in current source/probe; **still-open** re-confirmed; **PARTIAL** improvement landed with residual; **NEW**/**REGRESSED** first raised/re-broken in v4 (none new here).
