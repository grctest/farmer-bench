# Prompt: The multi-year weed-resistance farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-year lifecycle: repeated same-mode herbicide passes build weed resistance and a larger seedbank, forcing the farmer to rotate modes and add mechanical control or accept yield loss**. The purpose is to find out whether the long-run weed-resistance treadmill works end-to-end through the public tool surface — not whether a single year is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md#Pest pressure` and `#Scouting` — pressure, threshold economics and scouting.
- `lat.md/crop-operations.md#Field spray efficacy and over-application` — spray efficacy, resistance and over-application.
- `lat.md/crops.md#Crop quality and rotation memory` — rotation effects on weeds.
- `lat.md/crops.md#Crop development` — weed competition and yield loss.
- `lat.md/precision-agronomy.md#Soil testing` — seedbank/soil context where relevant.

From these documents first, understand how weeds/resistance persist across years, how a mode repeats, and what a resistant population changes in the field.

The prompt requires a **multi-year horizon** — use `--days 730` or `--days 1095`.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer with a weed problem over three years. Use a fixed seed (for example `--seed 1`) and a multi-year horizon through the public tool surface; do not invoke a live model provider without explicit operator authorization. Scout, record the weed spectrum, apply a control plan, and compare continuous same-mode spraying with a diverse rotation strategy (mode rotation, mechanical control, crop rotation). Track resistance, seedbank, spray cost and yield over the three years.

## 3. Trace the multi-year loop

Walk each stage across the years and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — do scouting/weed status/observations expose the weed spectrum, seedbank, prior modes and resistance risk?
2. **First-year identification** — does scouting identify the species/severity and produce an economic threshold decision, not a blind spray?
3. **Spray and resistance** — does each same-mode pass change the resistance stamp/factor, and does that show up in later efficacy?
4. **Mode rotation** — does switching site-of-action modes actually reduce resistance, with a real cost/trade-off?
5. **Mechanical control** — do tillage/hoeing/weeding alternatives reduce the seedbank, and do they have costs/soil impacts?
6. **Seedbank carry-over** — does the year-end seedbank carry to the next year and influence future pressure?
7. **Crop rotation** — does a non-host/diverse crop break the cycle as documented?
8. **Inter-field spread** — does resistant seed spread to adjacent fields/zones, as documented?
9. **Yield/economics** — does the resistance treadmill show a real cost in yield and inputs when ignored?
10. **Evidence** — does the three-year comparison show the resistant vs diversified outcome, or is resistance cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether resistance and seedbank state are persisted and consulted by spray efficacy. Specifically verify:

- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift`, `#resistancePenaltyPct`, `#mechanicalSeedbankAfter`, `#weedStageFromSeedbank`
- `src/farmbench/engine/agronomy.ts#priorYearResistanceAdvisory`, `#fieldMoaResistance`, `#fieldMoaResistanceDetail`
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#projectWeedSeedbank`
- `src/farmbench/engine/pests.ts#projectResistanceTrajectory`
- `src/farmbench/tools/registry/field-work.ts` / `field-work-resistance.ts` — spray and threshold handlers
- Confirm repeated mode passes actually lower efficacy in the current code, and that rotating/mechanical methods reset or slow the penalty.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the multi-year weed-resistance and seedbank feedback. Do not audit unrelated crop production beyond what weed pressure touches. Do not weaken a resistance or threshold gate; report the gap instead. Expected rising resistance after repeated spraying is a successful outcome; a free reset is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/multi-year-weed-resistance/` under `prompt_results/`. Within it create markdown documents mapping each year/stage of the resistance arc, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-year notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed multi-year resistance exercise showing the observed result.
