# Verification — preventive herd-health farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/community-welfare.md`, `lat.md/compliance-trade.md`, `lat.md/land-water.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`; input-schema fallbacks; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeTool`; `tools/registry/herd-health.ts#herdHealthToolEntries`; `engine/herd-health-programme.ts#scheduleHealthProgramme:97/#dueHealthTasks:423/#runHealthDiagnostic:200/#taskIsDue:397/#HEALTH_TASKS`; `engine/livestock-health.ts#healthCoverageRiskFactor`; `engine/livestock-disease.ts#vaccinateHerd/#vaccinationCoverageFor/#programmeCoveragePct/#advanceHerdDisease`; `engine/vaccine-efficacy.ts#vaccineEfficacy:7`; `engine/herd-work.ts#herdWorkFor:86/#advanceHerdWorkNight:438/#herdWorkAlerts`; `engine/labor-system.ts#runNightDomainPasses:700`; `engine/livestock.ts#createLivestockSystem`; `engine/livestock-tick.ts#advanceHerdForTick`; `tools/registry/animal-care.ts#animalCareToolEntries`; `engine/care.ts#recordCareTask:368/#careStatus/#herdIsNeglected`; `engine/livestock/call-vet.ts#callVetLivestock`; `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/livestock-health.ts#checkLivestockSaleAllowed`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `engine/observe.ts#buildObservation`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES`; `runner/lifecycle-drivers-environmental.ts:1746`; `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night pass → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- PHH-12 — **RESOLVED** (lane `v6-herd-health-programme-farmer` now exists at `persona-lanes.ts:70`; it is a `proxy:true` 90-day synthetic-lot lane, not a programme-priced lane).
- PHH-8 — **STILL OPEN** (`herd-work.ts:86-95,438-450`). PHH-11 — **STILL OPEN** (`herd-health-programme.ts:200`, `call-vet.ts`).
- PHH-6/4, Night wiring — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, disease outcomes and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- The proxy persona lane prices a synthetic lot, not full-programme coverage; it cannot establish preventive-care profitability.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
