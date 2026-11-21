# Prompt: The weed-program farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a weed-program manager** whose edge is clean fields without treadmill chemistry — managing the seedbank, herbicide carryover, same-mode resistance, and mechanical control within label rules. The purpose is to find out whether this narrower weed tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Soil (weed seedbank, herbicide carryover), Tillage strategy and field plans.
- `lat.md/compliance-trade.md` — Application label checks (resistance rules, weed-tool economics).
- `lat.md/precision-agronomy.md` — Pest pressure (resistance trajectories), Scouting.
- `lat.md/land-water.md` — Crop history and rotation (diversity effects on pressure).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — spray and tillage work-order tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a resistance-aware weed program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this clean-field farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks the seedbank, rotates herbicide modes, prices mechanical control against chemistry, and uses tillage and rotation to break pressure. It does not chase thresholds for insects or disease, trade, or run livestock — weed economics are the whole edge, and unlike the IPM scout it tests the multi-pass resistance path rather than single-treatment decisions.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`; does the agent see seedbank, carryover, and resistance state?
2. **Seedbank and carryover** — advancing the weed seedbank, decaying herbicide carryover, and their yield effects.
3. **Mode rotation** — same-mode resistance penalties and trip thresholds across sequential sprays.
4. **Mechanical control** — weed-tool decisions and economics versus another chemical pass.
5. **Tillage and rotation** — tillage policy effects on residue and erosion, rotation diversity and penalty effects on weed pressure.
6. **Label gates** — stage ladders, buffers, and REI constraining each pass.
7. **Profit** — does a fixed-seed 365-day year reward mode rotation and mechanical control and punish treadmill chemistry through efficacy loss, or is resistance cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`advanceWeedSeedbank`, `decayHerbicideCarryover`), `src/farmbench/engine/application-constraints.ts#` (`resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`, `weedToolDecision`, `WEED_TOOL_ECONOMICS`, `checkApplicationLabel`).
- `src/farmbench/engine/pests.ts#projectResistanceTrajectory` — compounding across seasons.
- `src/farmbench/engine/tillage-policy.ts#` (`TILLAGE_POLICIES`, `tillagePolicyFor`), `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (residue, fuel/wear scaling, cover-crop termination), `src/farmbench/engine/field-history.ts#` (`rotationPenaltyForFieldZone`, `rotationDiversityIndex`, `rotationAcceptance`).
- `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` and rotation-quality paths reaching settlement.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do seedbank, carryover, and resistance warnings surface with enabling tools before the next pass locks in the treadmill?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit insect/disease thresholds, fertility math, irrigation, or marketing except where a weed decision directly changes them. The lens is whether resistance-aware weed control is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/weed-program-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
