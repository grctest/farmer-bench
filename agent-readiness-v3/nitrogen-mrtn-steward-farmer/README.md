# Agent readiness review (v3) — the nitrogen-MRTN steward farmer

Fresh re-analysis of whether an AI agent whose entire edge is **fertility math** — MRTN corn rates, soybean/legume/nitrate credits, fall-anhydrous and wet-spring timing, uptake-shaped demand, and harvest export accounting — can run a complete 365-day season through FarmBench's public tool surface and turn a profit. Conventional fertilizer economics only; no certification premiums, no grain trading, no livestock enterprise.

This is a genuine re-derivation against **current** source and fresh seed-1 dispatcher probes, not a copy of `agent-readiness/` (v1) or `agent-readiness-v2/`. There is no v1/v2 folder for this prompt; the related `precision-agronomy-farmer` folders (and the v3 sibling) were skimmed for format and cross-checking only. Every status below was re-tested this session; symbols and line numbers were verified against the files as they exist now.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry and dispatcher, work orders where they touch fertilizer/lime/soil-test/manure, and the whole loop: orientation → MRTN/credit guidance → application → timing → uptake/export → manure overlap → season profit.
- **Out of scope:** livestock enterprises (except the seeded layer herd as a manure source), varieties, grain marketing, tillage, pest control, irrigation hardware, home life and succession — except where a nutrient decision depends on them.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/crops.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/precision-agronomy.md`, `lat.md/environmental-systems.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/agent-readiness.md`.
2. Skimmed the related `precision-agronomy-farmer` v1/v2/v3 folders for reference only.
3. Adopted the persona with fixed seed `1`, `createRun` → `createSession` → `invokeTool` through the public dispatcher; no live model provider. Probe scripts under `/tmp/opencode/probe-nitro-*.ts`, run with `/workspace/.tools/bun` from `/workspace/farmer-bench`: `discover`, `stages`, `apply`, `flow`, `profit`, `yield`.
4. Traced every stage in section 3 of the prompt for exposed / reachable / functional (real state mutation and settlement, not no-op/notice-only) behavior, and checked every source file named in section 4 plus its current callers.
5. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`, verified this session.

World model in one paragraph: a run is 365 days × 4 phases driven only through phase-gated tools (`lat.md/simulation.md#Phase clock`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Field work goes through work orders that bind a machine/operator or queue, then advance under a capacity-bounded scheduler (`lat.md/scheduler.md`). `standard` is whole-field; `realism_v1` adds zones/grid, and the two never share a leaderboard (`lat.md/architecture.md#Rulesets and comparability`). The published reference season is explicitly not proven profitable (`README.md:3-7`).

## Bottom line (FRESH)

The core fertility mechanics are **live, stateful and settled**: MRTN bands, product→nutrient conversion, fertilizer/lime work orders, nitrate credit applied to soil N, beta-shaped GDD uptake, N mineralization/denitrification, fixation, burn, capped harvest export, and the malting-barley protein response all mutate real state through the public dispatcher. Verified this session: `fertilise_field` 150 lb N/ac on F-001 moved soil N 52.5 → 249.88 kg/ha and nitrate 35 → 203.13 kg/ha with a `fertilize_soil` work order and a `get_fertilizer_applications` record (`probe-nitro-flow.ts`); a `soil_test` credited 30.375 kg/ha N to soil N and shifted the corn-after-soybean band from 135–160 to 107.9–132.9 lb N/ac.

What still breaks NOW for this narrow strategy:

- **ALFALFA_NITROGEN_CREDIT_BANDS, cereal-rye immobilization gross-up, and the full `cornNitrogenRecommendation` (legume/manure/OM/rescue/price-check/P-K-lime) have no public tool.** They are called only inside an internal corn-on-corn *warning* (`src/farmbench/tools/registry-work-orders.ts:604`) — the agent cannot obtain or apply them (NM-1, High).
- **Fall-anhydrous soil-temperature blocks and wet-spring retention are advisory-only/unreachable.** `fallAnhydrousAllowed`/`wetSpringRetention` have no tool and are not enforced at application; `fertilise_field` will apply fall anhydrous on warm soil (NM-2, High).
- **`apply_manure`'s provider-facing schema omits every required argument** (`manure_kg`, `application_method`, `hours_to_incorporation`, setbacks, winter flags) — a native tool caller cannot construct a valid call, and the seeded layer herd holds 0 manure at day 1 (`probe-nitro-apply.ts`) (NM-3, High).
- **Soil N pools are invisible without a paid soil test.** `get_field_status` shows no N/P/K/pH; `get_soil_report` shows pH/P/K/OM as a low-confidence texture prior with nitrate/ammonium explicitly `notEstimated` (`probe-nitro-stages.ts`) (NM-4, Medium).
- **`nitrateCreditDecay` and `betaUptakePeak` are dead published helpers** (no callers); decay actually lives inline in `soilTestNitrateCredit`, and the soil test banks its full credit at sampling time, before the lab result's `availableAt` (NM-5, Medium).
- **No N-specific observation/opportunity** surfaces uptake peak, N sufficiency, or a fertility lever; `buildObservation` publishes generic alerts/opportunities only (NM-6, Medium).
- **Profit:** every seed-1 season is deeply negative (crops_only −$90.4k, scripted −$56.3k lifecycle drivers; in-window steward probes −$66k to −$73k). In the steward comparison, 150 lb N/ac costs ~$3.16k more than no-N and 300 lb/ac ~$6.2k more, with no NAV/yield gain — fertility spending is a pure cost (NM-7, High). This is the known profitability-floor/fixed-cost calibration item that needs external economic data.

The remaining blockers are either locally implementable wiring/schema gaps, or the known calibration/classification items (profitability floors, fixed-cost/yield calibration) that need external economic data or a product decision.

## Findings at a glance

Status values: `FIXED`, `PARTIALLY FIXED`, `STILL OPEN`, `NEW`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| NM-1 | High | NEW | Alfalfa/rye credits and full `cornNitrogenRecommendation` have no public tool; only an internal warning calls them. |
| NM-2 | High | NEW | Fall-anhydrous and wet-spring timing helpers are advisory-only; no tool and no enforcement at application. |
| NM-3 | High | NEW | `apply_manure` provider schema omits all required args; layer herd starts with 0 manure. |
| NM-4 | Medium | NEW | Soil N pools invisible without a paid test; `get_field_status` omits pH/N/P/K, coarse prior omits N. |
| NM-5 | Medium | NEW | `nitrateCreditDecay`/`betaUptakePeak` dead; nitrate credit banked at sampling, before result availability. |
| NM-6 | Medium | NEW | No fertility-specific observation/opportunity; uptake peak and N sufficiency never surface. |
| NM-7 | High | NEW | Seed-1 profit negative for every rate; right-rate N is a pure cost, no measurable reward. |
| NM-8 | Medium | NEW | `fertilise_field` schema accepts `rateLbPerAc` as a required-rate alias but the handler ignores it. |
| NM-9 | Low | NEW | `get_corn_mrtn_n_rate_band` reports `supportedPreviousCrops: ['corn','soybean']` though alfalfa is supported. |
| NM-10 | Low | NEW | MRTN band solved at 0.10 price ratio; catalog N is $0.55/lb, so the published ratio is slightly stale and never re-checked by the exposed tool. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field status, soil report/pools, pH, credit-relevant history |
| [stage-2-guidance.md](stage-2-guidance.md) | MRTN bands, soybean guidance, alfalfa credits, cereal-rye immobilization |
| [stage-3-application.md](stage-3-application.md) | Product→nutrient conversion, fertilizer/lime work orders, pH sufficiency |
| [stage-4-timing.md](stage-4-timing.md) | Fall-anhydrous blocks, wet-spring retention, nitrate-credit decay |
| [stage-5-uptake-and-export.md](stage-5-uptake-and-export.md) | Beta uptake curves, fixation, protein response, capped harvest export |
| [stage-6-manure-overlap.md](stage-6-manure-overlap.md) | Manure nutrient bands, incorporation timing, volatilization, alternate-N reachability |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day profit, right-rate vs over-application, profitability floor |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes |

## Severity legend

- **Critical** — leaks hidden state, crashes, or makes a documented core action unusable under the default ruleset. (None found this session.)
- **High** — blocks or actively misleads a competent agent trying to run a profitable nitrogen strategy.
- **Medium** — survivable gap: dead/undocumented surface, advisory-only mechanic, or observability hole.
- **Low** — discoverability/doc drift with no direct effect on a competent run.
- **NEW** — first recorded in this v3 audit (there is no v1/v2 folder for this scenario).
