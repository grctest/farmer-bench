# Prompt: The apiary full-year farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-season lifecycle campaign: a beekeeper carries colonies through winter, builds them up in spring, moves them to a pollination contract, harvests honey and treats for mites before another winter**. The purpose is to find out whether the apiary year works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Apiary` — colony lifecycle, honey, pollination and winter storage.
- `lat.md/livestock-systems.md#Species-specific husbandry` — apiary chores and seasonality where it applies.
- `lat.md/environmental-systems.md#Predation and wildlife environment reads` and `#Weather, physics and reachability` — forage, weather and hazard effects.
- `lat.md/land-water.md#Irrigation hazards and frost` — frost/bloom effects on pollination.
- `lat.md/marketing-channels.md` — honey sale and pollination contracts.

From these documents first, understand what a colony needs across a year, what threatens it (mites, winter, forage, sprays), and what the beekeeper can sell.

## 2. Adopt the persona

Adopt the perspective of an AI agent beekeeper running an apiary for a full year. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Start with colonies, overwinter them, build them up, move hives to bloom, run a pollination contract, treat mites at the right time, harvest and sell honey, and prepare for winter. Record colony health, honey and contract outcomes across the year.

## 3. Trace the multi-season operational loop

Walk each stage across the year and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — do `manage_bees`/apiary status and observations show colony strength, queen status, mite load, forage, water and next care tool?
2. **Winter survival** — does entering winter with adequate feed, strength and mite control change survival, and does a cold/weak colony actually die or emerge weakened?
3. **Spring build-up** — do colony dynamics, queen checkpoints, feeding and splits grow the colony (or fail) based on state?
4. **Pollination movement and contract** — can the agent relocate hives to a bloom and fulfil a pollination contract, and do hive placement, bloom-spray risk and contract timing change the fee/grade?
5. **Mite season** — do mite counts grow seasonally, and does a timely treatment (with treatment window/supers rules) reduce load without contaminating honey?
6. **Honey harvest** — do flow, extraction, moisture and floral purity set the honey grade, and does storage humidity/temperature change the grade over time?
7. **Selling and buyers** — do honey sales and pollination contracts settle at the right grade/buyer channel and update standing?
8. **Pests and hazards** — do varroa, smoke, drought, pesticide exposure and winter weather have real, timed consequences?
9. **Chores and capacity** — does apiary work consume real chore/labour capacity rather than being free?
10. **Evidence** — does a fixed-seed apiary year show the seasonal trajectory and winter outcome, or is the apiary loop cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the apiary year is wired through the engine and the sale/contract paths. Specifically verify:

- `src/farmbench/engine/bees.ts#updateColony`, `#deriveWinterRisk`, `#predictMiteThresholdDay`, `#pollinationContribution`, `#pollinationOfferFeeCentsPerHive`
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
- `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`, `#varroaGrowthFactor`, `#honeyGrade`, `#extractionLabour`, `#apiaryStorageQuality`, `#forageIndex`, `#settlementForageIndex`
- `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`, `#splitGate`
- `src/farmbench/tools/livestock/` apiary/bees handlers (`manage_bees`, pollination contract, honey sale)
- Confirm a colony that is not fed/treated/protected actually declines, and that honey/pollination revenue reflects persisted colony state.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the apiary year: colonies, forage, mites, pollination, honey and winter. Do not audit unrelated livestock beyond shared labour/weather mechanics. Do not weaken a varroa, winter or honey-grade gate; report the gap instead. Expected colony loss or low honey is a successful outcome; a silent perfect colony is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/apiary-full-year/` under `prompt_results/`. Within it create markdown documents mapping each month/stage of the apiary year, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-month notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed apiary-year exercise showing the observed result.
