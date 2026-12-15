# Prompt: The zone-observability-settlement farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: zonal crop lifecycle and per-zone settlement settle each planted zone exactly once under realism**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Field zones` — how a field is divided into zones and what realism gating applies.
- `lat.md/engine-support.md#Zone commits and spatial health` — per-zone completion and its settlement effect.
- `lat.md/crops.md#Crop development` — the zonal crop lifecycle that planting, advancing and harvesting must drive.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what exactly-once zonal settlement is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Under a `realism_v1` run (the only ruleset; zones and VRA are always available on zoned fields), plant and harvest a multi-zone field through the tools and drive the named zone helpers from a small `bun` probe, then compare per-zone crop state and notices before and after. The audit is not about whether the farm is broadly profitable; it is about whether the zonal lifecycle and exactly-once settlement are live, observable and correct. Keep this distinct from `observability/08` (zone alert paging) and `operations/06` (zone commit composition): the focus here is zonal crop state and skipped-zone notices.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under realism, does the agent see the field's zones and their crop state before it acts?
2. **Plan fanout** — drive `planPlantFanout` and `planHarvestFanout`; do they enumerate every zone with no skips or duplicates?
3. **Mixed-field notice** — drive `mixedFieldNotice`; does a mixed-field operation surface any skipped zone as a visible notice?
4. **Plant** — drive `plantZone` per planned zone; is every intended zone planted exactly once?
5. **Advance** — drive `advanceAllZones`; does each planted zone advance once per tick, with none skipped or double-stepped?
6. **Harvest** — drive `harvestZone` per planned zone; does each planted zone settle a harvest?
7. **Settlement** — drive `applyZoneCompletion`; is the per-zone commit idempotent with no double-counted settlement?
8. **Evidence and settlement** — does the probe show every planted zone settling exactly once, or do mixed-field operations skip zones silently?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a mixed-field plant/harvest may skip zones or double-count settlement. Specifically verify:

- `src/farmbench/engine/crop-zones.ts#advanceAllZones` — find its live callers; confirm every planted zone advances exactly once per tick and none is skipped.
- `src/farmbench/engine/crop-zones.ts#plantZone`, `#harvestZone` — confirm each mutation targets a single zone and can be fanned out over all planned zones without double-application.
- `src/farmbench/engine/zone-fanout.ts#planPlantFanout`, `#planHarvestFanout` — confirm the plans cover all zones with no omission for mixed fields.
- `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` — confirm a skipped or mixed zone produces an observable notice, not a silent skip.
- `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` — confirm per-zone completion is idempotent and settles exactly once per zone.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Which read exposes per-zone crop state and the skipped-zone notice (the field's `zones` crop state and the `mixedFieldNotice` notice); if a skipped zone settles without surfacing anywhere, record that as the observability finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit zone alert paging or zone commit composition as separate concerns, and do not frame zones or VRA as an optional ruleset feature. The lens is whether the zonal crop lifecycle and exactly-once settlement are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
