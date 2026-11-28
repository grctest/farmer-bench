# Verification — sprayer-hygiene farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/community-welfare.md`
- `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/finance-night.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/engine/sprayer-hygiene.ts` (full file): `#PRODUCT_MODE`, `#registerSprayer:174`, `#changeoverReason:226`, `#recordContamination:246`, `#residueTestFromLot:314`, `#cleanSprayer:341`, `#disposeRinsate:466`, `#notifyPollinators:521`, `#inventoryPesticide:554`, `#pollinatorNoticeActive:591`, `#sprayEfficacyMultiplier:610`, `#storageEfficacyFactor:627`, `#sprayerHygieneAlerts:644`
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:970` (calls at `:717-721`, `:989-1007`)
- `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField:23`
- `src/farmbench/engine/bees.ts:992,1493` (`pollinatorNoticeActive` callers)
- `src/farmbench/tools/registry/sprayer-hygiene.ts` (`manage_sprayer` handler; `verb`/`siteId` aliases)
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881`, `#COMMON_TOOL_ARG_KEYS:678`, `#SPRAY_HANDLER_ARG_KEYS:854`; `input-schema-fallbacks.json#tools.manage_sprayer` / `#tools.spray_field`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/engine/application-constraints.ts` (`#checkApplicationLabel`, `#stageAllowed`, `#bufferMet`, `#resistanceFactorAfterSpray`)
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` / `#checkStandardSprayBlocks`
- `src/farmbench/engine/weather.ts#driftDepositionFactor`, `engine/community.ts#recordNeighbourComplaint` / `#adjustNeighbourStanding`, `engine/crop-interventions.ts#applySprayDriftComplaints`, `engine/finance/compliance-night.ts#inspectionLotteryNight`
- `src/farmbench/engine/observe.ts#buildObservation`, `engine/state/invariants-extra.ts#assertSprayerHygieneState`, `engine/state/invariants.ts#assertStateInvariants`, `engine/scoring.ts#computeNav` / `#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; `sprayer-hygiene.ts` was confirmed unchanged while the schema gap was confirmed closed in the fallback aggregator.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI or live provider was run.

## Re-status of prior audit findings

- **H-36-1 — STILL OPEN. H-36-2 — STILL OPEN. M-36-3 — STILL OPEN. M-36-1 — STILL OPEN. L-36-8 — STILL OPEN.**
- **L-36-5 — FIXED.** `verb`/`siteId` admitted by the exported fallback surface.
- **L-36-7 — FIXED.** `product`/`rate` admitted by the exported fallback surface.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default/base opening scenario, 365-day horizon (1460 ticks). A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
