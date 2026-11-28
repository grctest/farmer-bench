# Verification — preventive herd-health farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/livestock-systems.md`
- `lat.md/livestock.md`
- `lat.md/community-welfare.md`
- `lat.md/compliance-trade.md`
- `lat.md/land-water.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/invariants.md`
- `lat.md/scoring.md`
- `lat.md/finance.md`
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
- `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`
- `#routineOperatorSkill:91`
- `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`
- `#dueHealthTasks`
- `#runHealthDiagnostic`
- `#taskIsDue:397`
- `#HEALTH_TASKS`
- `#herdHealthAlerts`
- `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor`
- `#checkLivestockSaleAllowed`
- `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`
- `#vaccinationCoverageFor`
- `#programmeCoveragePct`
- `#advanceHerdDisease`
- `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`
- `src/farmbench/engine/herd-work.ts#herdWorkFor:86`
- `#advanceHerdWorkNight:438`
- `#herdWorkAlerts`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/engine/livestock.ts#createLivestockSystem`
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
- `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`
- `src/farmbench/engine/care.ts#recordCareTask:368`
- `#careStatus`
- `#herdIsNeglected`
- `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock:18`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- PHH-12 — STILL OPEN (source-verified + committed-artifact). No programme lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- PHH-8 — STILL OPEN (source-verified). `herdWorkFor:86` and `advanceHerdWorkNight:438` re-read; synthetic view retained.
- PHH-11 — STILL OPEN (source-verified). No `recordCareTask` call in `herd-health-programme.ts` or the new `call-vet.ts`.
- PHH-6/4 — CLOSED (re-verified). Due gating and operator-skill authority are live.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
