# Prompt: The sprayer-hygiene farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a chemical-handling steward** whose edge is clean equipment — registering sprayers, cleaning changeovers, disposing rinsate legally, notifying pollinators, and keeping every application inside its label. The purpose is to find out whether this narrower spray-hygiene tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Sprayer hygiene and changeover, Application label checks, Documents and label constraints.
- `lat.md/precision-agronomy.md` — Pest pressure (treatment decisions, resistance trajectories).
- `lat.md/tool-domains.md` — Work-order tools (spray gates, label checks), Schema fallbacks.
- `lat.md/community-welfare.md` — Community standing (drift complaints, neighbour sensitivity).
- `lat.md/crops.md` — Interventions (spray coverage, drift, re-entry).

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a label-clean spray operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this contamination-free spray program and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent registers sprayers, cleans between incompatible loads, disposes rinsate through the legal path, notifies pollinators, and only sprays inside rate/stage/buffer/REI/resistance label rules. It does not choose pest strategy, trade grain, or run livestock — hygiene and legality are the whole edge, and unlike IPM tacticians it tests the equipment and compliance path rather than the treatment decision.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — sprayer inventory and load state; does the agent see registered machines, current loads, and residue?
2. **Registration and loads** — registering sprayers and loading products with mode-of-action classes.
3. **Changeover** — uncleaned-changeover detection, priced cleanout charging labour/water/disposal, and enforcement at the spray work-order gate including overrides.
4. **Rinsate** — legal versus illegal disposal paths, costs, and detection risk.
5. **Pollinators and storage** — pollinator notices, pesticide storage efficacy decay.
6. **Label gates** — rate, crop, stage, drift, buffer, wind, REI, and same-mode resistance rules blocking or pricing applications, plus contamination efficacy debits.
7. **Standing** — drift complaints and neighbour-standing effects of clean versus dirty applications.
8. **Profit** — does a fixed-seed 365-day year reward clean equipment and punish contamination and violations through efficacy and fines, or is hygiene cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a compliant year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/sprayer-hygiene.ts#` (`PRODUCT_MODE`, `changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`, `storageEfficacyFactor`).
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` — changeover enforcement and override acceptance; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` — contamination debit application.
- `src/farmbench/engine/application-constraints.ts#` (`CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `LABEL_VIOLATION_CODE`, `CROP_STAGE_LADDER`, `stageAllowed`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`) and `src/farmbench/tools/work-order-label-checks.ts#` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`, `isBlockingLabelReason`).
- `src/farmbench/engine/community.ts#` (`driftComplaintRisk`, `recordNeighbourComplaint`, `adjustNeighbourStanding`, `driftDepositionFactor`), `src/farmbench/engine/crop-interventions.ts#` (`sprayCoverageEfficacy`, `applySprayDriftComplaints`, `reiEntryOutcome`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do residue, cleanout needs, label blocks, and notice duties surface with enabling tools before a spray is rejected or fined?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pest-threshold strategy, beneficial insects, fertility, or marketing except where a spray-hygiene decision directly changes them. The lens is whether clean equipment and legal applications are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/sprayer-hygiene-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
