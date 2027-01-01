# Prompt: The genius best-practice farmer

You are auditing FarmBench for agentic readiness under **one narrow operator-style lens: a highly skilled farmer uses the full best-practice toolkit — soil tests, scouting, variety and population choice, timely field work, cover crops, rotation, tidy records and a disciplined marketing plan — and the benchmark must reward that skill rather than hide it behind dead paths or exploits**. The purpose is to find out whether the best achievable play is genuinely supported — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — soil, nutrient, crop quality, rotation and harvest fundamentals.
- `lat.md/precision-agronomy.md` — scouting, soil testing, variable rate, strip trials and thresholds.
- `lat.md/marketing-channels.md` — marketing plan, scale-up selling, basis and forward contracts.
- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` — planning the year before action.
- `lat.md/validity.md` — the fairness/exploit gates that keep best play separate from a cheat.
- `lat.md/scoring.md#NAV and outcomes` — what a good year is actually scored on.

From these documents first, understand which practices the benchmark is supposed to reward and how the score measures them.

## 2. Adopt the persona

Adopt the perspective of an expert operator who reads the docs and follows best practice. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Build a whole-farm plan, soil-test and scout, choose crops/varieties/populations for the soil and season, time planting, nutrient and spray passes precisely, use cover crops and rotation, maintain equipment, record evidence, and scale into sales instead of dumping at harvest. Compare the result with a no-op/simple control on the same seed and explain where the gain came from.

## 3. Trace the best-practice year

Walk the year and check whether each best practice is actually available and rewarded:

1. **Discovery** — does `get_profit_levers` expose the available levers with their prerequisite tools, and are all of them genuinely reachable?
2. **Planning** — does a written whole-farm plan and crop plan guide the season, with a real cash-flow and budget reconciliation?
3. **Information** — can the expert buy soil tests, scouting and forecasts, and do those results actually change a decision (variety, rate, timing)?
4. **Precision** — do variable-rate prescriptions, population/depth choices, calibration and weed thresholds change yield/cost as promised?
5. **Timing** — does precise planting/spraying/harvest timing actually beat the late/early alternative on the same seed?
6. **Rotation and soil** — do cover crops, rotation and amendments produce their documented N/soil-health benefits instead of disappearing into a dead seam?
7. **Protection and maintenance** — do timely scouting, spraying and upkeep preserve yield and machinery condition better than neglect?
8. **Marketing** — do marketing plans and staged sales beat a single harvest dump, and is the gain real rather than an accounting artifact?
9. **Records and compliance** — do tidy records, certifications and filings pass without an unexplained blocker?
10. **Comparison** — is the best-practice result strictly better/achievable without an exploit, and does the design's anti-exploit suite still hold?
11. **Evidence** — can the expert path reach a stable, reproducible terminal state on the fixed seed?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the rewarding mechanics are live and that no hidden gate blocks a correct expert path. Specifically verify:

- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`, `#opportunityAvailabilityReport`
- `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/varieties.ts`
- `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/field-history.ts`, `src/farmbench/engine/intercropping.ts`
- `src/farmbench/engine/marketing-contracts.ts`, `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/validity/exploits.ts`, `src/farmbench/validity/metamorphic.ts` — the expert plan cannot be a cheat
- Confirm each premium/high-yield practice is priced from persisted state, not a stub.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on whether the expert path works and is rewarded. Do not weaken a gate or add rewards; report any hidden blocker or exploit that makes the expert path unattainable or trivial.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/genius-best-practice-year/` under `prompt_results/`. Within it create markdown documents mapping each practice to the mechanics and score effect, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-stage notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed expert-vs-control comparison showing the observed result.
