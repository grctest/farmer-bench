# Prompt: The IPM threshold-scout farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a threshold-driven pest manager** whose edge is restraint — scouting first, treating only at economic thresholds from degree-day and leaf-wetness models, and managing resistance so chemistry keeps working. The purpose is to find out whether this narrower IPM tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md` — Scouting, Pest pressure, Beneficial insects, Vertebrate pests.
- `lat.md/compliance-trade.md` — Application label checks (rate/stage/buffer/REI/resistance rules).
- `lat.md/crops.md` — Yield and harvest (pest pressure feeding quality), Interventions.
- `lat.md/weather.md` — Daily weather and leaf-wetness drivers of disease.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — scouting, spray, and beneficial tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a threshold-driven pest program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this spray-only-when-it-pays farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scouts on schedule, checks degree-day and infection pressure against economic thresholds, sprays inside label rules when justified, and rotates modes to avoid the resistance treadmill. It does not run livestock, trade, or expand — restraint is the whole edge, and unlike the sprayer-hygiene farmer it tests the treatment decision rather than the equipment path.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — scouting records and history, pest-pressure reads; does the agent see truth with cost and bounded history?
2. **Scouting** — visit fees, per-acre pricing, owner-hour bounds, observation shaping of findings.
3. **Thresholds** — degree-day pressure, economic-threshold pressure, disease-infection pressure driving treat/wait decisions.
4. **Treatment** — spray work orders inside label gates, coverage efficacy, resistance penalties for same-mode repeats.
5. **Alternatives** — beneficial releases and mechanical weed control as non-chemical options with real costs.
6. **Trajectory** — multi-season resistance compounding from repeated chemistry.
7. **Profit** — does a fixed-seed 365-day year reward threshold discipline and punish calendar spraying through cost and resistance, or is restraint cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/pests.ts#` (`PEST_PROFILES`, `advancePestPressure`, `diseaseInfectionPressure`, `pestTreatmentDecision`, `pestDegreeDayPressure`, `economicThresholdPressure`, `projectResistanceTrajectory`).
- `src/farmbench/engine/scouting.ts#` (`SCOUTING_BASE_FEE_CENTS`, `SCOUTING_CENTS_PER_ACRE`, `scoutingTruth`, `scoutingObservation`, `createScoutingRecord`, `scoutingCostCents`, `scoutingOwnerHours`, `SCOUTING_HISTORY_LIMIT`).
- `src/farmbench/engine/application-constraints.ts#` (`checkApplicationLabel`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`, `weedToolDecision`, `WEED_TOOL_ECONOMICS`), `src/farmbench/engine/beneficials.ts#` (`BENEFICIAL_PROFILES`, `releaseBeneficials`, `beneficialFieldFactor`).
- `src/farmbench/engine/agronomy.ts#fieldPestQuality` — pest and beneficial factors actually reaching crop quality.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do pressure readings, threshold advice, and resistance warnings surface with enabling tools before the window to treat closes?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit sprayer hygiene mechanics, fertility, irrigation, or marketing except where a pest decision directly changes them. The lens is whether threshold-driven pest control is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/ipm-scout-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
