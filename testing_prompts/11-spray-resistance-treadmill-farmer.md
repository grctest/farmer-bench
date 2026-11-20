# Testing prompt: The spray-resistance treadmill farmer

This is **not** a recommended production strategy. It is a stress test of the repeated-use paths: same-mode spraying, sprayer changeover hygiene, drift complaints, PPE and certification, label/REI gates, and resistance trajectory. The question is whether repeated use degrades efficacy and triggers consequences in the live simulation rather than only in docs.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md` — Pest pressure, resistance trajectory, beneficial insects.
- `lat.md/compliance-trade.md` — Application label checks, Sprayer hygiene, PPE, Records and logbooks.
- `lat.md/crop-operations.md` — Interventions (spray coverage efficacy, drift, REI).
- `lat.md/environmental-systems.md` — Worker safety; `lat.md/community-welfare.md` — neighbour standing and complaints.
- `lat.md/tool-domains.md` — Work-order label checks; `lat.md/scheduler.md` — work orders.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what repeated spraying is supposed to change.

## 2. Test objective

Adopt the perspective of an agent that repeatedly sprays the same mode of action, skips sprayer cleanout on an incompatible changeover, disposes rinsate illegally, ignores drift setbacks and REI, and never buys PPE or certifications. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization. Watch efficacy, resistance, complaints, injuries, and score across the season.

## 3. What to exercise and verify

1. **Same-mode resistance** — `projectResistanceTrajectory` and `resistanceFactorAfterSpray` degrade efficacy across the season; `RESISTANCE_SAME_MODE_TRIP` applies.
2. **Changeover** — `changeoverReason` returns `UNCLEANED_CHANGEOVER` and the spray work-order gate blocks unless an override is accepted; `cleanSprayer` charges labour/water/disposal.
3. **Rinsate** — illegal path carries a seeded detection roll and a penalty; legal path priced correctly.
4. **Drift/complaints** — wind/buffer checks and `applySprayDriftComplaints` move neighbour standing; `crop_damage` complaint kind appears.
5. **REI/labels** — re-entry blocks field work until `reiUntilTickFromHours`; label reasons block unsafe orders.
6. **Safety/PPE** — missing PPE and certifications raise Night injury hazard; `buyPPE`/`certifiedRateMultiplier` lower it.
7. **Outcome** — does the treadmill reduce yield/quality and score, or can the agent spray forever at no cost?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/pests.ts` (`projectResistanceTrajectory`, `pestTreatmentDecision`, `economicThresholdPressure`, `diseaseInfectionPressure`), `src/farmbench/engine/application-constraints.ts` (`resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`, `checkApplicationLabel`, `stageAllowed`, `bufferMet`, `reiUntilTickFromHours`).
- `src/farmbench/engine/sprayer-hygiene.ts` (`PRODUCT_MODE`, `changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`, `storageEfficacyFactor`), `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer`.
- `src/farmbench/tools/work-order-label-checks.ts` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`), `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`/`reiEntryOutcome`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`.
- `src/farmbench/engine/community.ts` (`recordNeighbourComplaint`, `COMMUNITY_COMPLAINT_KINDS`), `src/farmbench/engine/safety.ts`/`safety-system.ts` (`buyPPE`, `ppeHazardFactor`, `certifiedRateMultiplier`, `heatInjuryFactor`), `src/farmbench/engine/labour-compliance.ts#buyPPE`.
- `src/farmbench/tools/registry/field-work.ts#spray_field`, `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/engine/observe.ts#buildObservation`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken labels or change resistance constants; report any free-repeating spray path as a defect.

## 6. Deliverables

Create a new folder named `testing-readiness/spray-resistance-treadmill-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per repeated-use path, citing the relevant `lat.md` docs and source files, recording measured efficacy/complaint/injury outcomes, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
