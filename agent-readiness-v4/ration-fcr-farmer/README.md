# Ration / FCR farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as a **feed-efficiency nutritionist** — phased mixes scored against needs, heat-adjusted intake, water sizing, bunk discipline, switch penalties and reserve cover. v4 re-derives every v3 finding against current source; `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were consulted so applied fixes are credited, not re-reported as open.

## Scope

- **In scope:** four-phase clock and Night herd passes; `SPECIES_RATIONS`/`TMR_COMPONENTS`/`evaluateRation`; growth curves and FCR; thermal bands/heat intake/water sizing/freeze/bunk/switch penalties; sequential share allocation and hunger/thirst tiers; reserve cover and mortality; feed hazards, minerals, copper toxicity; forage home-grown feed; NAV.
- **Out of scope (prompt §5):** breeding, health programmes, grazing rotations, price strategy, household/succession life, except where a ration decision changes them.

## Method

1. Read `prompts/49-ration-fcr-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line.
3. Ran one light fixed-seed probe (`/tmp/opencode/probe-v4-rf.ts`, `createRun({seed:'1'})` → `createSession`, plus `exportToolSchemas()` and `feedHazard()`): confirmed all ration/heat/bunk/water/TMR keys are now exposed in provider schemas, `feedHazard` still returns `Unknown ingredient` for a catalog SKU, and the opening herd has zero feed/water reserves. Growth/NAV counterfactuals are **source/artifact-verified, runtime not re-probed**.

## Fresh bottom line

The nutrition engine remains mechanically live and now exposes its controls: a seed-1 probe found `components`, `rationId`, `phase`, `bunkCmPerHead`, `troughSpaces`, `flowLpm`, `moldRisk`, `transitionDays`, `grainLotId`, `proteinLotId`, `mineralLotId`, `heatedWater` in the provider schemas of `manage_livestock`, `manage_water` and `mix_tmr` — **RF-3 FIXED**. Night hazard handling was broadened: `livestock-tick.ts:879-925` now fires `feedHazardHealthFactor` and `feedHazardLotNotice` on wet-holding, damp, spoilage or copper-mismatch lots even though the `feedHazard` ingredient table itself still answers `Unknown ingredient` for a catalog SKU (RF-4 mostly fixed). Published profitability flags are now verified bidirectionally against recomputed profit (seeds 2–3 profitable, seed 1 unprofitable); no ration-specific band exists.

**Still open:** ration completeness is still caller-declared with only one lot debited (RF-2); opening herds still start with zero feed/water reserves (probe: `H-001 0 0`, RF-6); observation still lacks ration score/cover/hazard/bunk fields (RF-5); FCR still has no scored efficiency metric (RF-8); and species keys still diverge across growth/calibration tables (RF-9). Verdict: **the tech tree is now discoverable and settled**, but its central "physical mix" and "pre-shortage observability" gaps remain, so feed efficiency is real production math without an economic scoreboard.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RF-1 | High | PARTIAL | Published flags verified bidirectionally; seed 1 unprofitable, seeds 2–3 profitable. |
| RF-2 | High | still-open | Ration completeness caller-declared; only one lot debited; no physical multi-component mix. |
| RF-3 | High | FIXED | Ration/heat/bunk/water/TMR keys now in provider schemas (probe-confirmed). |
| RF-4 | Medium | mostly FIXED | Tick now fires hazard health cuts/notices on real lots; `feedHazard` ingredient table still catalog-blind. |
| RF-5 | Medium | still-open | Observation lacks ration score, cover days, hazard/bunk/water warnings. |
| RF-6 | Medium | still-open | Opening/purchased herds start with zero feed/water reserves (probe-confirmed). |
| RF-7 | Medium | mostly FIXED | `sizeWater` now used by the water handler and tick `waterAvailability`; flat-penalty residual. |
| RF-8 | Low | still-open | FCR changes time-to-market, not a scored gain/kg-feed metric; cap still stalls growth. |
| RF-9 | Low | still-open | `swine`/`swine_finish` and `feedlot`/`beef_feedlot` key divergence persists. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Herd status, growth/reserve reads, opportunity surface |
| [stage-2-mix-design.md](stage-2-mix-design.md) | `SPECIES_RATIONS`, `evaluateRation`, `mix_tmr`, declarative-mix defect |
| [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) | Thermal bands, heat intake, water sizing, freeze, forage cover |
| [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) | Sequential shares, hunger/thirst tiers, bunk space, switch penalties |
| [stage-5-growth.md](stage-5-growth.md) | Curves, weight-at-age, FCR-to-gain, BCS drift |
| [stage-6-hazards.md](stage-6-hazards.md) | Mold/mycotoxin, copper, minerals, catalog hazard trigger |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed NAV and why nutrition is not yet rewarded |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **High** — blocks a correct/profitable feed-efficiency year or corrupts a core mechanic; **Medium** — dead mechanic, missing decision info or uncalibrated outcome; **Low** — naming/discoverability drift.
- Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
