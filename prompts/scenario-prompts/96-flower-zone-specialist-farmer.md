# Prompt: The flower-zone specialist farmer (per-zone cuts and lot integrity)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a zone-based flower producer** who manages bloom production on zoned fields, tracking per-zone cut counts, units, quality, and lot IDs, with no bushel fallback for stems and verified repeat-cut parity across zones. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/spatial-realism.md` and `lat.md/spatial-internals.md` — Field zones, coverage masks, and per-zone soil/spray state.
- `lat.md/crops.md` — Crop development; Yield and harvest; `flowering` stage and crop-quality history.
- `lat.md/crop-operations.md` — Operation handlers; Harvest losses and field history; Quality grading.
- `lat.md/scheduler.md` — Work orders, Coverage and zones, Carry-over and resume.
- `lat.md/invariants.md`, `lat.md/state-seams.md`, `lat.md/scoring.md` — Zone invariants, lot IDs, and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md` — Zone tool registration and argument normalization.
- `lat.md/finance.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — settlement and current implementation leads.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, zones, and the public tool surface are supposed to work, and what a zoned flower enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this zoned flower farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds or inherits management zones, plants bloom crops by zone, records a cut count and grade for each zone, mints a distinct lot ID per zone per cut, holds stems without converting them to grain units, and repeats cuts so that zone-level parity can be compared. It does not run livestock, a whole-farm rotation plan, or a cooler/value-added line beyond what a zone cut requires. The distinguishing test is that every cut, unit, quality value, and lot is attributable to a specific zone and survives a field-level rollup without loss.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset id, opening scenario/state and active domains, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Report technical support and economic viability separately.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, and `get_field_status`; can the agent enumerate zone ids, acres, soil/quality state, current stands, and the next enabling tool before any zone is planted?
2. **Zone setup** — `createFieldZones` or `buildFieldZonesFromPlan`/`buildFieldZonesFromSamples`; verify `FIELD_ZONES_MIN`/`FIELD_ZONES_MAX`, `ZONE_ACRES_TOLERANCE`, unique ids, and `zoneAcresTotal` against the parent field.
3. **Per-zone planting** — `plantZone` through `parseZoneScope`, `planPlantFanout`, and `bindRunnableCropWorkOrder`; verify `validateZonePlant`, acre bounds, seed/acre units, and `mixedFieldNotice` handling when zones disagree.
4. **Per-zone cut counts** — `harvestZone` through `planHarvestFanout`; verify each zone returns a positive integer count, a unique lot ID, and a cut number, and that `fieldRollupCropId` does not collapse distinct zone stands.
5. **Units and quality per zone** — trace `fieldZonesYieldFactor`, `dailyQualityProduct`, and `withStandTelemetry`; verify a stem/bunch unit is preserved per zone and that no `bu` fallback or root-weight unit converts a flower lot. Record the missing stem unit as a finding.
6. **Lot IDs and no bushel fallback** — `consumeInventoryQuantity` and `postharvest` lot minting; verify a zone cut lot cannot be sold or consumed as a grain lot, that duplicate lot IDs are rejected, and that field-level rollup keeps provenance.
7. **Repeat-cut parity** — schedule a second cut in every zone and compare counts, grade, and lot structure across zones under the same seed; verify parity or an explained zone-specific cause rather than a first-cut-only implementation.
8. **Observation, durability, and profit** — `buildZoneAlerts`, ledger/NAV settlement, and invariants after Night and a year boundary; reconcile per-zone labor and revenue, repeat a cycle, and keep technical support separate from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Zones are implemented for crops generally, but there is no flower crop id, no per-zone stem/bunch unit, and no zone-level cut counter. **Do not cite invented symbols** such as `zoneFlowerStand`, `zoneCutCount`, `stemLotUnit`, or `flowerHarvestZone`. Cite only the nearest-owner symbols below, and record every missing flower-zone capability — crop compatibility, cut counter, stem unit, lot namespace, observation line, and invariant — as a **finding** with the exact file/symbol where it belongs. A generic zone path that has never been exercised by a cut crop is evidence of absence, not proof of a flower loop.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Zone creation and bounds through `src/farmbench/engine/field-zones.ts#createFieldZones`, `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN`, `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MAX`, `src/farmbench/engine/field-zones.ts#ZONE_ACRES_TOLERANCE`, `src/farmbench/engine/field-zones.ts#zoneAcresTotal`, `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor`, and `src/farmbench/engine/field-zones.ts#assertFieldZones`.
- Per-zone planting and harvest through `src/farmbench/engine/crop-zones.ts#plantZone`, `src/farmbench/engine/crop-zones.ts#validateZonePlant`, `src/farmbench/engine/crop-zones.ts#harvestZone`, `src/farmbench/engine/crop-zones.ts#fieldRollupCropId`, `src/farmbench/engine/zone-fanout.ts#parseZoneScope`, `src/farmbench/engine/zone-fanout.ts#planPlantFanout`, `src/farmbench/engine/zone-fanout.ts#planHarvestFanout`, `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice`, and `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- Per-zone quality and units through `src/farmbench/engine/crop-zones.ts#withStandTelemetry`, `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `src/farmbench/engine/postharvest.ts#lotQuantityKg`, `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, and `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit`.
- Lot and sale integrity through `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`.
- Observation and durability through `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit whole-farm rotation planning, fertility, pest control, or value-added processing except where a zone decision directly changes a cut, its unit, or its lot. The lens is whether zone-level flower production is live, separable, and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/flower-zone-specialist-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/zone-fanout.ts`.
Resolved since audit: ZO-05 resolved - `zone-observability.ts` exposes `cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` and `buildZoneAlerts` emits a flower-specific line; also ZO-06 (`flower_cull`) and AUD-03.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) ZO-04 - zone tools are `realism_v1`-gated (README.md:14); under the recorded `standard` control the whole-field flower cycle is canonical, and `zoneStandPlanterParity` has no live caller.