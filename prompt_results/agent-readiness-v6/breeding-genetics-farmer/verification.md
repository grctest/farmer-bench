# Verification — breeding and genetics farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/livestock-systems.md`
- `lat.md/livestock.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/invariants.md`
- `lat.md/enterprise-economics.md`
- `README.md`
- `CHANGELOG.md`
- `docs/reference/scripted-year-baseline.json` (lens-id check)

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
- `#availableToolsForState`
- `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus`
- `#manageLivestockDepth`
- `src/farmbench/engine/livestock-genetics.ts#selectMatings`
- `#selectionIndex`
- `#inbreedingCoefficient`
- `#pedigreeInbreedingPct`
- `#resolveCalvingGenetics`
- `#geneticsBookValueAdjustment`
- `#ledgerBreedingCandidates:553`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`
- `src/farmbench/engine/livestock-breeding.ts#breedingReady`
- `#advanceHerdGestation`
- `#defaultCullPriceCentsPerHead`
- `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`
- `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`
- `#advanceReproductionNight`
- `#transferEmbryo`
- `#donorGeneticsStamp:289`
- `#advancedReproductionAlerts:431-466`
- `src/farmbench/engine/livestock-ration.ts#conceptionProbability`
- `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP`
- `#ensureIndividuals`
- `#expressEpd`
- `#appendGeneticsRecord`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:356`
- `src/farmbench/tools/livestock/registry-livestock.ts:2151,2502`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun:968`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- BG-14 — STILL OPEN (source-verified + committed-artifact). No genetics field in `scoring.ts` and no lane in `lifecycle-drivers-environmental.ts:1589` after the 2026-11-28 commits.
- BG-16 — STILL OPEN (source-verified). Alert objects still carry only id/message/severity.
- BG-17 — RESOLVED (re-verified). Symbol exists; residual path/visibility note is documentation-only.
- BG-07/15 — CLOSED (re-verified). Donor stamp and hypothetical candidate boundary are live.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
