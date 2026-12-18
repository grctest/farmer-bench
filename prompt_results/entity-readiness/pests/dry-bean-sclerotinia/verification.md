# Verification — dry_bean_sclerotinia

## Scope and configuration

- Prompt executed in full: `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md`.
- Design docs read first: all non-test Markdown directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), with priority on `precision-agronomy.md`,
  `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`,
  `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md`, `architecture.md`, `scheduler.md`,
  `season-workflows.md`, `error-model.md`; plus root `README.md` and `CHANGELOG.md`.
  `plans/` and `deferred/` were not used to establish current status.
- Persona record: seed `1` (declared), ruleset `realism_v1`, canonical `standard`
  opening state (dry bean with sunflower in rotation), horizon 365 days / 4 phases.
- Prior report in this folder read as **historical lead only**; its claims were
  re-derived from current source rather than accepted.

## Evidence classes used

| Class | Used for |
|---|---|
| `source-verified` | all current code/symbol/caller-graph claims, profile magnitudes, gate predicates, arithmetic |
| `committed-artifact` | catalog crop values (`dry_bean.json`, `sunflower.json`), `SEASON_HORIZON_DAYS`, published tool/schema version |
| `historical` | prior report in this folder; `lat.md` narrative treated as intent, not proof of runtime |
| `runtime-probed` | **none** — no runtime evidence in this audit |

## What was traced (source-first)

1. `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeTool` (`tools/registry.ts`, `runner/tool-validation.ts`,
   `runner/dispatcher.ts`). Registry uniqueness asserted at construction; no
   placeholder or duplicate `spray_field`/`scout_field`/harvest registration found.
2. `engine/pests.ts#PEST_PROFILES`, `#profileForCropState`,
   `#pestDegreeDaysForDay`, `#leafWetnessHours`, `#diseaseInfectionPressure`,
   `#sclerotiniaDiseasePressure`, `#pestSettlementEconomics`,
   `#pestSettledValueFactor`, `#pestTreatmentDecision`,
   `#economicThresholdPressure`, `#CROP_SPRAY_WINDOWS`, and the advisory helpers.
3. Caller graph of every named helper: `pestDailyGrowth` and
   `projectResistanceTrajectory` have zero callers; `pestLossBand` and
   `pestDegreeDayPressure` have both settlement/advisory callers as documented;
   `pestTreatmentDecision` has three all-state-derived callers.
4. Live pressure path: `agronomy.ts#pestPressureComponents` /
   `#fieldPestQuality` / `#weedCompletionCharges` / `#fieldMoaResistance`,
   `crop-zones.ts#cropWeatherStress`, `crop-completion-harvest.ts#applyHarvestCompletion`
   / `#sclerotiniaHarvestSettlement`, `yield.ts#diseaseSeverityYieldFactor`,
   `crop-quality.ts#sclerotiniaTimingGrade` / `#ROTATION_PATHOGEN_HOST_GROUPS`.
5. Compliance/economics: `application-constraints.ts` (label, resistance),
   `beneficials.ts`, `wildlife.ts`, `market-sale-paths.ts#settledLotPriceCents`,
   `grade-discounts.ts`, `scoring.ts`, `tick.ts#runTick`,
   `state/invariants.ts#assertStateInvariants`.
6. Observation: `observe-alerts.ts` (head-rot, spray-window, infection alerts),
   `observe-views.ts:5077` (pest alerts published), `observability.ts`
   (field status and spray-stop readouts), `scouting.ts` + `field-work-advisory.ts`
   (scouting truth and advisory).

## Not done (explicitly forbidden or unauthorized)

- No `bun test`, `npm test`, test harness, CI check, or full check chain.
- No live model provider / LLM API invocation.
- No fixed-seed dispatcher probe (no explicit operator authorization); runtime
  behavior was **not re-probed** and no runtime success is claimed.
- No source, test, catalog, config, or `lat.md/` file was modified. Only the four
  report types in `prompt_results/entity-readiness/pests/dry-bean-sclerotinia/` were
  written; prior files there were overwritten.

## Results

- Overall verdict: **Partially functional**.
- Technical support: strong for the core loop on both hosts; four Medium parity /
  wiring gaps (DBS-01 sunflower status read, DBS-02 sunflower window alert,
  DBS-03 discarded timing value factor, DBS-08 missing insufficient-cash spray
  rejection) and four Low gaps.
- Economic viability: **not established** (source-derived thresholds only; no
  runtime probe, no entity-specific lens).
- Finding counts: Critical 0, High 0, Medium 4, Low 4.
- A source-only audit can establish the defects above; it cannot establish that a
  fixed-seed 365-day dispatcher run reaches terminal state cleanly. That is why
  Stage 11 is `not verifiable` rather than `fully functional`.
