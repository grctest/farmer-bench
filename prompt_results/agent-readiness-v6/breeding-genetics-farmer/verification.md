# Verification — breeding and genetics farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`; input-schema fallbacks; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeTool`; `tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `tools/livestock/registry-livestock-depth.ts#getGeneticsStatus/#manageLivestockDepth`; `engine/livestock-genetics.ts#selectMatings/#selectionIndex/#inbreedingCoefficient/#pedigreeInbreedingPct/#resolveCalvingGenetics/#geneticsBookValueAdjustment/#ledgerBreedingCandidates`; `tools/livestock/registry-livestock-husbandry.ts#breedLivestock`; `engine/livestock-breeding.ts#breedingReady/#advanceHerdGestation/#defaultCullPriceCentsPerHead`; `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; `engine/advanced-reproduction.ts#scheduleSyncProtocol/#advanceReproductionNight/#transferEmbryo/#donorGeneticsStamp/#advancedReproductionAlerts:431`; `engine/livestock-ration.ts#conceptionProbability`; `engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP/#ensureIndividuals/#expressEpd/#saleGateForHerd/#appendGeneticsRecord`; `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/livestock-husbandry.ts#arrivalStandstill`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `tools/livestock/registry-livestock.ts#sellLivestock`; `tools/registry/markets.ts#marketsToolEntries`; `engine/observe.ts#buildObservation`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES`; `runner/lifecycle-drivers-environmental.ts:1746`; `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night advance → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- BG-14 — **RESOLVED** (lane `v6-genetics-index-selection-farmer` now exists at `persona-lanes.ts:56`; it is a `proxy:true` 90-day synthetic-lot lane, not an EPD-priced lane).
- BG-16 — **STILL OPEN** (`advanced-reproduction.ts:431-457` has no `enablingTool`).
- BG-17, BG-07/15 — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, calf crop and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- The proxy persona lane does not settle genetic gain; multi-year potential remains unpriced in a one-year horizon.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`; changed files `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
