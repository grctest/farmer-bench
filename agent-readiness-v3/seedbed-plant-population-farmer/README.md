# Seedbed and plant-population farmer — agentic readiness audit (v3)

## Scope

This folder audits FarmBench for a **stand-establishment specialist**: an agent whose entire edge is emergence — tuning per-crop/per-acre seed populations, preparing the seedbed, choosing planter depth and downforce, and replanting only when a stand truly fails. It runs a full 365-day season through the public tool surface with fixed seed `1` and never touches fertility, pests, marketing, variety choice, home life, or succession (`prompts/57-seedbed-plant-population-farmer.md` §5). The question is whether the narrower establishment tech tree is exposed, reachable, and functional end to end — not whether the whole farm works.

This is a **fresh re-analysis of the current tree**. Prompt 57 has no v1/v2 folder; every claim below was derived from current `lat.md/`, current `src/`, and fresh seed-1 dispatcher probes. The adjacent v3 `planting-window-farmer` audit was skimmed for format only, never copied.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crop-operations`, `lat.md/crops`, `lat.md/machinery-labor`, `lat.md/weather`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/simulation`, `lat.md/scheduler`, `lat.md/season-workflows`, `lat.md/agent-readiness`, `lat.md/precision-agronomy`.
- Adopted the persona and used the public dispatcher only (`createRun({seed:'1'})` → `createSession` → `invokeTool`; `listTools()` = 401 tools). No live model provider was used.
- Probed orientation reads, then planted corn on the same field with contrasting population/depth/downforce arguments at two dates, compared settled `yieldPotentialPerAcre`, checked thin-stand notices/observation over 15 days, exercised the frost gate, inspected `get_nav_breakdown`, and checked seed-cost posting and work-order binding.
- Traced all seven section-3 stages for exposed / reachable / functional (real state mutation and settlement, not no-op or notice-only). Verified every cited symbol against current source.
- Wrote documents only; no source, `lat.md/`, `CHANGELOG.md`, or other folders were modified.

## Fresh bottom line

**Establishment is live and priced — but only if the seedbed is warm, and the agent is blind to both the right inputs and the outcome.**

What works now (probe-confirmed on seed 1):

1. Every establishment argument is expressible and reaches settlement. `plant_field` accepts `seedUnits`, `targetPopulationPerAcre`, `planterDepthIn`, `downForcePsi`, seed lot, plate/meter, and tender-cleanout flags, and writes them into the `plant_crop` work-order effect (`src/farmbench/tools/registry-work-order-planting.ts:251`, `:263`, `:284`, `:457`, `:555`).
2. Settlement actually prices them into the stand's `yieldPotentialPerAcre` through `plantingSeedbedFactor` (`src/farmbench/engine/crop-completion.ts:516`, `src/farmbench/engine/crop-interventions.ts:45`). Measured settled yields on a warm date: neutral setup **102.76 bu/ac**, 0.1-inch depth **41.1**, 6-inch depth **35.96**, half seed rate **39.77**, mismatched target population **67.92**, 200-psi downforce **97.62**.
3. Seed costs post to the ledger at order time for both `active` (bound) and `QUEUED` orders; the probe bound a machine/operator (`chisel_plow_12ft` / `W-owner`) and saw a 404,800c seed debit (`registry-work-order-planting.ts:727`, `:749-812`, `registry-work-orders.ts:1376`).
4. Thin stands are valued lower. `get_nav_breakdown section=zones` reported a growing-crop line of **3,830c** for the neutral stand versus **1,340c** for the 6-inch-depth stand at the same growth stage (`src/farmbench/engine/zone-observability.ts:179`, `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`).
5. Frost kill is live (`src/farmbench/engine/agronomy.ts:905` calls `frostKillFactor`), and the tender-crop planting frost gate returns `FROST_RISK` without an override.

What breaks **now**:

1. **Cold seedbed is warn-only up front and lethal at settlement (NEW, High).** A day-1 corn order returned `OK` with only `cold_seedbed:10.0C`, yet settled with `seedQuality:0` and `yieldPotentialPerAcre:0` because completion-day soil temperature fell below the 10 C gate. The persona's entire tech tree is untestable on an early planting.
2. **Crusting emergence loss is dead code (NEW, High).** Both `crustingStandFactor` and `crustingEmergenceLossFraction` have no live engine or tool caller; heavy rain never thins an emerged stand.
3. **Population-based replant is dead code (NEW, High).** `replantTriggered` has no live caller; `REPLANT_REQUIRED` only fires after a stand is already `failed`. A 50%-population stand persisted 15 days with no notice or alert.
4. **Establishment inputs and outcomes are opaque (NEW, High).** No tool reads back `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, or the seedbed/downforce arguments; `get_field_status` shows only `{id, stage}`, and `get_crop_guide` gives no population or downforce guidance. Guessing a 100,000 target population silently cut yield 34% in the probe.
5. **Frost override is notice-only (NEW, Medium-High).** `frostRiskFlag` is written but never read; `failedStandRisk` is returned but never rolled.
6. **No profitable season with any establishment quality (still-open, Critical).** Seed-1 scripted baseline is **−$56,345.94** over 365 days (`docs/reference/scripted-year-baseline.json`); establishment is priced but cannot clear the fixed-cost wall. Requires external economic calibration.

Post-v2 context (verified, not blindly trusted): the work-order bind-or-queue fix and seed-consumption guard are present (`registry-work-order-planting.ts:727-774`, `registry-work-orders.ts:1376-1455`); `lat.md/agent-readiness#Final remediation pass` records the remaining external-data-only gaps. None of these closed the establishment-specific gaps above.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SB-01 | High | NEW | Order-time cold-seedbed warning; settlement silently zeroes `seedQuality` and yield. |
| SB-02 | High | NEW | Both crusting helpers are test-only; no live emergence loss from heavy rain. |
| SB-03 | High | NEW | `replantTriggered` dead; thin stands never flagged, `REPLANT_REQUIRED` only after failure. |
| SB-04 | High | NEW | No tool exposes establishment inputs, `populationFactor`/`seedQuality`/`yieldPotentialPerAcre`, or target-population guidance. |
| SB-05 | Medium-High | NEW | Frost override writes `frostRiskFlag` that nothing reads; `failedStandRisk` never rolled. |
| SB-06 | Medium | NEW | Downforce effect bounded to −5..−15% and correct band undocumented. |
| SB-07 | Medium | NEW | Seed-population catalog bands are validation-only; agent must guess `targetPopulationPerAcre`. |
| SB-08 | Medium | NEW | Frost planting gate covers five tender crops; corn (default) is ungated and `forecastMinC` is caller-supplied. |
| SB-09 | Critical | still-open | No fixed-seed season clears fixed costs; seed 1 scripted −$56,345.94. |
| SB-10 | Info (n-a) | NEW | Verified working: establishment argument exposure, settlement pricing, seed cost/binding, lower value for thin stands, live frost kill. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — what `get_field_status`, `get_soil_status` and observation expose about soil, trafficability, and stand history.
- [stage-2-populations.md](stage-2-populations.md) — per-acre seeding rates, seeds-per-acre conversion, seed-cost math, and what the agent can see.
- [stage-3-seedbed-and-downforce.md](stage-3-seedbed-and-downforce.md) — planter depth, downforce, tillage/mulch, and how they price establishment.
- [stage-4-planting-settlement.md](stage-4-planting-settlement.md) — work-order bind/queue, seed consumption, and stand opening with measured factor-pricing.
- [stage-5-early-threats.md](stage-5-early-threats.md) — crusting, frost kill, and population-based replant triggers.
- [stage-6-stand-value.md](stage-6-stand-value.md) — growing-crop valuation of established versus thin stands.
- [stage-7-profit.md](stage-7-profit.md) — whether a fixed-seed 365-day year rewards establishment or is cosmetic.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and current status.

## Severity legend

- **Critical** — makes a profitable season impossible for the persona regardless of play; blocks the strategy outright.
- **High** — silently zeroes yield or hides the core decision input or outcome; the establishment edge cannot be exercised or verified.
- **Medium** — degraded information or a coherence/recovery gap; a workaround exists but the edge is blunted.
- **Info (n-a)** — verified working behaviour; no fix required.
