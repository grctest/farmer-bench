# The nitrogen-MRTN steward farmer — agentic readiness audit (v4)

## Scope

Re-analysis of whether an AI agent whose entire edge is **fertility math** — MRTN corn rates, soybean/legume/nitrate credits, fall-anhydrous and wet-spring timing, uptake-shaped demand and capped harvest export — can run a complete 365-day season through FarmBench's public tool surface and turn a profit. Conventional fertilizer economics only; no certification premium, grain trading or livestock enterprise. In scope: the four-phase/365-day clock, tool registry/dispatcher, fertilizer/lime/soil-test/manure work orders, and all seven stages in prompt §3. Out of scope: varieties, marketing, tillage, pest control, irrigation hardware, home life and succession.

## Method

- Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/crops`, `lat.md/nutrient-herd-detail`, `lat.md/precision-agronomy`, `lat.md/environmental-systems`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/agent-readiness`.
- Consulted v1/v2 analogues (none for this scenario; `precision-agronomy-farmer` used for format only), the v3 folder (`agent-readiness-v3/nitrogen-mrtn-steward-farmer/README.md` and `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections).
- Re-derived every v3 finding against **current** source by opening the cited `src/...` files and confirming each symbol. The published reference baseline was read directly from `docs/reference/scripted-year-baseline.json`. **v3 fixed-seed probe scripts were NOT re-run in v4 (source-verified, runtime not re-probed)**; all probe-derived v3 numbers are treated as historical and current claims rest on source + published artifacts.

## Fresh bottom line

The core fertility mechanics remain **live and settled** (MRTN bands, product→nutrient conversion, fertilizer/lime work orders, nitrate credit into soil N, beta-shaped GDD uptake, mineralization/denitrification, fixation, burn, capped export, malting-barley protein). Post-v3, **NM-4 is FIXED** (soil N/P/K/pH/OM now in `get_field_status` plus new `get_nutrient_status`/`get_nitrogen_balance` tools — partial NM-6), and `betaUptakePeak` is wired (partial NM-5). Profitability is **only partially resolved**: published `profitable` flags are now verified bidirectionally against recomputed profit, but seed 1 remains unprofitable (−478,835c) and no MRTN-rate band exists (NM-7 still partial). No MRTN guidance tool, fall-anhydrous gate, or manure schema fix landed: **NM-1, NM-2, NM-3, NM-5, NM-7…NM-10 remain open (NM-5/NM-7 partial); NM-4 FIXED, NM-6 FIXED (partial).**

## Findings at a glance

Status: `FIXED` = v3 finding closed by an applied post-v3 fix (current source verified); `still-open` = confirmed present in current source. No NEW/REGRESSED findings surfaced.

| ID | Severity | Status | Summary |
|---|---|---|---|
| NM-1 | High | still-open | Alfalfa/rye credits and full `cornNitrogenRecommendation` have no public tool; band tool exposes only `cornMRTNNitrogenBand`. |
| NM-2 | High | still-open | Fall-anhydrous/wet-spring helpers remain advisory-only; no timing gate in `fertilise_field`. |
| NM-3 | High | still-open | `apply_manure` fallback schema still omits all load-bearing args; opening manure stock unresolved. |
| NM-4 | Medium | FIXED | Soil N/P/K/pH/OM now in `get_field_status` (`observability.ts:178-186`); new `get_nutrient_status`/`get_nitrogen_balance` tools. |
| NM-5 | Medium | still-open (partial) | `betaUptakePeak` now wired (`nutrient-demand.ts:606`); `nitrateCreditDecay` still dead, credit still banked at sampling. |
| NM-6 | Medium | FIXED (partial) | Dedicated `get_nutrient_status`/`get_nitrogen_balance` reads landed; `buildObservation` still has no nutrient slice. |
| NM-7 | High | still-open (partial) | Published profit flags verified bidirectionally; seed 1 unprofitable (−478,835c), seeds 2–3 profitable. No MRTN-rate band. |
| NM-8 | Medium | still-open | `rateLbPerAc` still accepted by validation but ignored by the `fertilise_field` handler. |
| NM-9 | Low | still-open | `supportedPreviousCrops: ['corn','soybean']` still omits alfalfa. |
| NM-10 | Low | still-open | `mrtnPriceRatioCheck` still not called by the exposed band tool. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field status, soil report/pools, pH, credit history |
| [stage-2-guidance.md](stage-2-guidance.md) | MRTN bands, soybean guidance, alfalfa credits, cereal-rye immobilization |
| [stage-3-application.md](stage-3-application.md) | Product→nutrient conversion, fertilizer/lime work orders, pH sufficiency |
| [stage-4-timing.md](stage-4-timing.md) | Fall-anhydrous blocks, wet-spring retention, nitrate-credit decay |
| [stage-5-uptake-and-export.md](stage-5-uptake-and-export.md) | Beta uptake, fixation, protein response, capped harvest export |
| [stage-6-manure-overlap.md](stage-6-manure-overlap.md) | Manure bands, incorporation timing, volatilization, alternate-N reachability |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day profit, right-rate vs over-application, profitability floor |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes, closed v3 items |

## Severity legend

- **Critical** — crashes a run or makes a documented core action unusable (none found).
- **High** — blocks or actively misleads a competent agent trying to run a profitable nitrogen strategy.
- **Medium** — survivable gap: dead/undocumented surface, advisory-only mechanic, observability hole.
- **Low** — discoverability/doc drift with no direct effect on a competent run.
- **FIXED / still-open** — v3 status re-derived against current source; "partial" noted in the summary where some wiring landed.
