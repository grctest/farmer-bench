# Prompt: The label-compliant applicator farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a label lawyer** whose edge is legality — checking every product label for rate, crop, stage, buffer, drift, pollinator, re-entry, and resistance rules before any application leaves the tank. The purpose is to find out whether this narrower label tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Application label checks (the single label gate), Documents and label constraints.
- `lat.md/precision-agronomy.md` — Pest pressure (treatment decisions that must pass the gate).
- `lat.md/community-welfare.md` — Community standing (drift complaints from illegal applications).
- `lat.md/crops.md` — Interventions (REI entry outcomes, drift complaints).
- `lat.md/tool-domains.md` — Work-order tools (label checks, zone spray blocks, rejection taxonomy).

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a label-clean application program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-rejected spray program and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent checks every label before ordering the pass, respects stage ladders and buffers, honours REI, and rotates modes to stay inside resistance rules. It does not decide pest strategy, clean sprayers, or write tickets — the label gate is the whole edge, and unlike the spray-ticket writer (who documents the job) it tests the gate itself: what passes, what blocks, and why.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — crop stages, buffers, wind, REI clocks; does the agent see the gate inputs?
2. **Label table** — product labels as data: rate, crop, stage, buffer, pollinator, re-entry, resistance.
3. **Gate checks** — the single check function returning coded reasons for every application.
4. **Zone blocks** — per-zone spray blocks adding to field-level decisions.
5. **Rejection taxonomy** — only `PHI`, `REI`, `PLANT_BACK` and `BUFFER` block a zoned or whole-field spray; rate, wind, drift, pollinator and stage cuts are advisory/priced-only, so verify which path each reason takes.
6. **Consequences** — REI entry outcomes, drift complaints, standing effects, and resistance penalties of gated versus ungated passes.
7. **Profit** — does a fixed-seed 365-day year reward label discipline and punish violations through rejections and fines, or is the gate cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block legal applications. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/application-constraints.ts#` (`CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `LABEL_VIOLATION_CODE`, `CROP_STAGE_LADDER`, `stageAllowed`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours`, `REI_OVERRIDE_MODES`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`).
- `src/farmbench/tools/work-order-label-checks.ts#` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`, `isBlockingLabelReason`), `src/farmbench/tools/registry-work-orders.ts` spray creation gates.
- `src/farmbench/engine/crop-interventions.ts#` (`reiEntryOutcome`, `applySprayDriftComplaints`, `sprayCoverageEfficacy`), `src/farmbench/engine/community.ts#` (`driftComplaintRisk`, `recordNeighbourComplaint`, `driftDepositionFactor`).
- Spray work-order tools — are rate, stage, buffer, and override arguments expressible, and do rejections name the enabling fix?
- `src/farmbench/engine/observe.ts#buildObservation` — do stage, buffer, REI, and resistance states surface with enabling tools before an application is rejected?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pest-threshold strategy, sprayer cleaning, ticket writing, or marketing except where a label decision directly changes them. The lens is whether the label gate is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/label-compliant-applicator-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
