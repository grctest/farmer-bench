# Verification record — broiler audit

## Method

1. Read the full prompt `plan-prompt/animals-02-broiler.md` (92 lines).
2. Read all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`, treating `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the implementation map. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/` and all prior audit output folders were not consulted for status.
3. Formed all findings **source-first** by reading current `src/farmbench/**` code: catalog (`catalog/animals.ts`, `catalog/data/animals/animals.json`, `catalog/data/products/livestock.json`), tool registries (`tools/registry.ts`, `tools/registry-types.ts`, `tools/livestock/*`, `tools/registry/{markets,animal-care,poultry,manure,manure-storage,species-husbandry,housing}.ts`), engine (`livestock*.ts`, `poultry.ts`, `care.ts`, `predation.ts`, `observe*.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `manure-storage.ts`, `calibrated-livestock.ts`, `zone-observability.ts`), and invariants (`state/invariants*.ts`).
4. Searched callers of every named helper (`heatIntakeFactor`, `broilerPhaseForAge`, `BROILER_PHASES`, `evaluateRation`, `rationSwitchPenalty`, `assessBrooder`, `weightAtAgeKg`, `cullClassForHerd`, `processorDeliveryAcceptance`, `withdrawalTicksRemaining`, `recordTreatment`, `advanceHerdDisease`, `herdWelfare`, `callVetLivestock`, `predationRisk`, `depopulationPlan`, `advanceHatcheryNight`, `setIncubatorEggs`, `placeChicks`, `enterpriseDailyOutput`, `controlZoneMiles`) to distinguish live callers from advisory constants. Results: all are live through `herdDiscipline`, sale gate, follow-up action tables, Night passes and the registry — except `enterpriseDailyOutput` and `controlZoneMiles`, which have no callers (BR-14, BR-09).
5. Traced `TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools`/`exportToolSchemas` (`:519-599`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeToolCore` (`runner/dispatcher.ts:881,1154-1179,1385-1389`) → handler → engine mutation → scheduler/Night (`tick.ts:26-106`, `labor-system.ts:582-614`) → observation (`observe.ts`) → ledger/scoring → `assertStateInvariants` (`state/invariants.ts:89`).

## Evidence labels applied

- **source-verified**: every stage-doc trace claim and every finding (current code re-derived directly).
- **committed-artifact**: catalog figures (`animals.json`, `livestock.json`) and the enterprise-wide reference profitability figures (`README.md:3-5`, `CHANGELOG.md`). Used only as published values, never as proof of current behavior.
- **runtime-probed**: none. No fixed-seed public-dispatcher probe was run because the operator authorization required by the prompt was not granted.
- **historical**: none relied upon.

## Explicitly not performed (per contract)

- No `bun test`.
- No full `bun run check` chain / lint / typecheck audit.
- No live model provider call.
- No fixed-seed public-dispatcher probe; all runtime behavior marked **not re-probed**.
- No changes to source, tests, catalogs, configuration or `lat.md/`. Only files under `entity-readiness/animals/broiler/` were written.
- No sibling output folders touched.

## Gate summary applied to all 12 stages

| Gate | Result across stages |
|---|---|
| Exposed | Pass — one registry entry per tool; duplicate names throw; provider-visible schemas admit handler arguments and aliases. |
| Reachable | Partial — BR-01 (no 300-min, housing bypass), BR-06 (unmanaged heat skip). |
| Executed | Pass for named helpers — dispatcher validation/normalization/idempotency route to real handlers; Night callers confirmed for hatchery, layer program, predation, species chores, manure storage. |
| Effective | Partial — BR-02, BR-03, BR-04, BR-07, BR-09, BR-10, BR-11. |
| Observable and recoverable | Mostly pass — enabling tools and specific codes present; BR-06 (no forward broiler heat alert), BR-08 (no task dedup). |
| Settled and durable | Pass for ledger/invariants; BR-11 (dual manure stores). |
| Repeatable and economical | Technical: pass (source) with 84-day cycle and 12-batch cap inside 365 d. Economic: **Not verifiable** (no authorized runtime probe; no broiler-specific profitability evidence). |

## Cross-check: claims that were disproved by source (not assumed from prior reports)

- `heatIntakeFactor`, `broilerPhaseForAge`, `rationSwitchPenalty` and `assessBrooder` are **not** dead helpers: all have a live caller in `herdDiscipline` (`livestock-husbandry.ts:201-427`), which is invoked by `advanceHerdForTick` (`livestock-tick.ts:595`). The defect is *gating* (BR-06) and *completeness modeling* (BR-04), not absence of callers.
- `depopulationPlan` is live (`registry-livestock-followups.ts:460`); the HPAI gap is the control-zone constant and natural occurrence (BR-09), not depopulation/indemnity.
- `processorDeliveryAcceptance` is live at two outlets (`registry-livestock-depth.ts:557`, `tools/registry/markets.ts:1111`) and caller weight/grade overrides are ignored; the grading defect is the third outlet `process_livestock` (BR-03).
- A 63-day finish is not source-proven impossible: `weightAtAgeKg('broiler', 63) = 3.5 kg` (`livestock-growth.ts:142-166`), `peakDailyGainKg = 0.06` over 63 days can supply the 3.46 kg gain, and 21 + 63 = 84 < 365. This is source arithmetic, not a runtime success claim.
- Buying 2,500 broilers does not break the genetics ledger: `appendGeneticsRecord` self-bounds at 400 (`livestock-cohorts.ts:864-882`).

## Project checklist note

The standing `lat check` documentation validator was invoked twice and returned `Check failed` with no diagnostic output. The audit wrote nothing under `lat.md/` (the contract prohibits it), so this failure is pre-existing and outside the scope of this read-only audit; it was not treated as a Broiler finding and no documentation was altered to mask it.

## Final verdict

- **Overall:** Partially functional
- **Technical support:** Partially functional
- **Economic viability:** Not verifiable
- **Severity counts:** Critical 0, High 4, Medium 7, Low 3
