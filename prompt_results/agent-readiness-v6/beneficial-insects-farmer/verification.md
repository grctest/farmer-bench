# Verification record — the beneficial-insects farmer

## Constraints honored

- **No tests or test commands** were run (`bun test`, `npm test`, the full check chain and CI
  gates were all skipped per operator instruction).
- **No live model provider / LLM API** was invoked.
- **No fixed-seed dispatcher probe** was authorized; runtime behavior is **not re-probed**.
  All positive/negative regression scenarios in `findings-and-fixes.md` are static expectations.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the ten markdown
  deliverables in `prompt_results/agent-readiness-v6/beneficial-insects-farmer/` were written.

## Persona actually recorded

Seed `'1'` (declared, not executed), ruleset `realism_v1` (the sole ruleset,
`run-config.ts#resolveRunConfig:202,233`), opening `standard` (`configId: 'standard'`, single
40-acre `F-001`, cash 10,000,000c, operating line 5,000,000c — `scenario.ts:82-83,708-747,769-774`),
horizon 365 days / 1,460 ticks / 4 phases (`calendar.ts:5-14`). Seed 1 or generic reference
profitability is not used as proof for this strategy. The persona buys releases matched to
`soybean_aphid`/`corn_rootworm`/`two_spotted_spider_mite`, times them inside 25–35 day windows, and
skips sprays; it does not calibrate sprayers, trade or run livestock.

## Docs read first (design intent)

Per prompt §1, all non-test Markdown directly under `lat.md/` was enumerated and `lat.md/tests/**`
and `lat.md/.cache/**` were excluded. The focused docs read in full were `precision-agronomy.md`
(Pest pressure, Beneficial insects), `crops.md` (Yield and harvest, Greenhouse climate and IPM),
`compliance-trade.md` (Application label checks), `finance.md` (Ledger), `tool-domains.md`
(Registry groups, Schema fallbacks, Argument normalization), `tool-catalog.md`, `tool-plumbing.md`,
`tools.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `lat.md` and
`provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/`
were not used to establish current status. Key intent quotes:
`lat.md/precision-agronomy.md:63-71` and `lat.md/crops.md:195-201`.

## Source trace performed (current `src/farmbench`)

Start points: `tools/registry.ts#TOOL_REGISTRY` (`:844-905`),
`providerVisibleTools` (`:968-970`), `exportToolSchemas` (`:1157-1217`),
`availableToolsForState` (`:1054-1088`), `REQUIRED_TOOL_ARGS` (`:491`, release at `:563-566`),
`runner/tool-validation.ts#validateToolArgs` (`:252-327`),
`tools/registry-types.ts#normalizeToolArgKeys` (`:354`),
`tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`/`#fallbackArgKeysFor` (`:297`, `:1401`),
`runner/dispatcher.ts#invokeTool` (`:1535-1583`). From each public tool, handler → engine mutation
→ scheduler/Night → observation → ledger/scoring → invariants were followed.

### Required symbol checks (prompt §4)

| Required check | Current result | Class |
| --- | --- | --- |
| `field-work.ts#fieldWorkToolEntries` / `greenhouse.ts#greenhouseToolEntries` | Release at `field-work.ts:1721-1797`; greenhouse at `greenhouse.ts:40-285`. Both folded into `TOOL_REGISTRY`; duplicate names throw at `:908-917`. | source-verified |
| `registry.ts#TOOL_REGISTRY` / `#exportToolSchemas` | Both provider-visible, neither placeholder; closed schemas emitted for both tools via `fallbackInputSchema` (`:435-465`). | source-verified |
| `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor` | `release_beneficials` = `action, beneficialId, beneficial_id, fieldId, field_id, lotId, lot_id`; `manage_greenhouse` = `action, beneficial, beneficialId, beneficial_id, fieldId, field_id, mode, setpointC, targetHumidityPct, verb`. `beneficial` correctly greenhouse-only; `lotId` missing from greenhouse (BI-06). | source-verified |
| `registry-types.ts#TOOL_ARG_ALIASES` / `#normalizeToolArgKeys` | `beneficial_id → beneficialId` (`:315`), `field_id → fieldId` (`:276`); snake forms normalised before validation (`tool-validation.ts:256`). | source-verified |
| `runner/tool-validation.ts#validateToolArgs` / `dispatcher.ts#invokeTool` | Required alternatives enforced as `VALIDATION_ERROR`; uncaught `TypeError` → `HARNESS_ERROR` via `classifyToolError` (`tool-codes.ts:1017-1030`, dispatcher `:1558-1568`) — BI-03. | source-verified |
| `beneficials.ts#BENEFICIAL_PROFILES` / `#releaseBeneficials` / `#beneficialSuppression` / `#beneficialFieldFactor` | 4 profiles, field release pays/caps/records, pest-specific suppression with floor 0.4; `beneficialFieldFactor` advisory-only. | source-verified |
| `agronomy.ts#fieldPestSuppression` / `#fieldPestQuality` / `#createAgronomySystem` | Live settlement call at `:1715`; `pestQuality` written at `:2033`; `withBeneficials(q)=1−(1−q)×factor` (`:1060-1061`). | source-verified |
| `pests.ts#PEST_PROFILES` / `#advancePestPressure` / `#pestTreatmentDecision` | Beneficial-targeted guilds are insects on corn/soybean only; `pestTreatmentDecision`/`pestAdvisoryPressure` have advisory-only callers (`field-work-advisory.ts:165-176`, `info-economy.ts:744`). | source-verified |
| `greenhouse-climate.ts#releaseGreenhouseBeneficials` / `#greenhouseDiseaseFactor` / `#advanceGreenhouseNight` / `#greenhouseAlerts` via `labor-system.ts#createLaborSystem` | Counter is recomputed nightly from dated records (`:510`) and reduces a humidity-disease factor (`:214`); release is cost 0 (`:640`) and crop-gated at the tool (BI-02). | source-verified |
| `crop-operations.ts#applySprayWorkOrder` / `crop-interventions.ts#reiEntryOutcome` / `application-constraints.ts#checkApplicationLabel` | Insecticide expiry real (`:1108-1137`) but silent (BI-07); REI and label gates real. | source-verified |
| `observe.ts#buildObservation` / `ledger.ts#postLedgerEntry` / `state/invariants.ts#assertStateInvariants` / `state/invariants-extra.ts#assertExpansionState` / `scoring.ts#scoreFarmRun` | Catalogue published (`:363-374`), closed-ledger `TypeError` (`:162-167`), `assertCropAnimalCareState` at `invariants.ts:141`, `assertExpansionState` at `:148`, NAV inventory sums `valueCents` (`scoring.ts:771-775`). | source-verified |

### New/relevant symbols from the prompt's implementation notes

| Symbol | Current wiring | Class |
| --- | --- | --- |
| `beneficials.ts#MIN_SUPPRESSION` (`:63`) | Floor 0.4; never binds for published profiles (max efficacy 0.4 → factor 0.6) — BI-05. | source-verified |
| `pests.ts#pestAdvisoryPressure` (`:1027-1046`) | Advisory only; caller at `field-work-advisory.ts:165`. | source-verified |
| `pests.ts#pestObservationAlerts` (`:735-818`) | Live in observation tail (`observe-views.ts:5077`); advisory `spray_field` alerts, not release effects. | source-verified |
| `beneficials.ts#cropRelevantBeneficialSuppression` (`:331-353`) | Live settlement helper; resolves H-61-1. | source-verified |
| `beneficials.ts#activeBeneficialReleaseView` (`:246-275`) | Live in scout + observation; resolves M-61-2. | source-verified |

### Caller sweeps worth recording

- `beneficialFieldFactor` callers: `field-work.ts:790` (scout), `beneficials.ts:271` (view). No
  settlement caller — settlement uses `fieldPestSuppression` → `cropRelevantBeneficialSuppression`.
- `beneficialSuppression` callers: `beneficials.ts` helpers only, reached from settlement through
  `cropRelevantBeneficialSuppression` and from reads through `beneficialFieldFactor`/view.
- `pestTreatmentDecision`/`pestAdvisoryPressure` are advisory-only; they do not fake a treatment or
  release effect in settlement.
- `advanceGreenhouseNight` is composed into Night via `labor-system.ts:544` and `systems.ts:193`.
- `uniqueBeneficialReleaseId` is re-exported from `core/ids.ts` and called at
  `beneficials.ts:179`; invariants enforce global id uniqueness (`invariants-extra.ts:499-502`).

### Resolved vs still-open, re-derived

- Resolved and **not** re-reported: H-61-1, M-61-2, M-61-3, M-61-1/L-61-2 (see README and
  findings-and-fixes "Resolved since prior audit").
- Still open at current owners: BI-01 (`beneficials.ts#consumeBeneficialLot`/`#releaseBeneficials`,
  `scoring.ts#collectRawSums`) and BI-02 (`BENEFICIAL_PROFILES`/`#beneficialTargetsCrop`,
  `greenhouse.ts#greenhouseToolEntries`).
- Additional source-verified: BI-03 (harness fault), BI-04 (evidence gap), BI-05/06/07 (Low drift).

## Evidence-class ledger

- **source-verified:** all stage matrices, traces, caller sweeps and findings in this folder.
- **committed-artifact:** `CHANGELOG.md:151` claim that settlement/NAV consequences for the
  beneficial/entity wave were posted, and `lat.md/precision-agronomy.md:63-71` /
  `lat.md/crops.md:195-201` intent text. Read as dated claims, not proof today's path succeeds.
- **runtime-probed:** none.
- **historical:** `prompt_results/entity-readiness/beneficials/*` and
  `prompt_results/agent-readiness-v6/ipm-scout-farmer/`, `.../apiary-orchard-pollination-grade-farmer/`
  were read only after source findings were formed, to align finding IDs and avoid re-reporting
  resolved items.

## Evidence limitations / gaps

1. No dispatcher run means exposed/schema/phase predicates were verified statically; no claim is
   made that a fixed-seed 365-day attempt reaches terminal state without harness faults.
2. No profitability claim is made. The persona is declared but not executed; source-derived
   arithmetic bounds the upside but cannot prove or disprove seed-1 profitability.
3. Committed `docs/reference` artifacts and `CHANGELOG` claims are dated evidence, not re-computed.
4. The avoided-cost figures for skipped sprays were not computed because no spray call was probed.
5. Provisional/source register rows (`catalog/provisional.ts`, `catalog/source-register.ts`) and
   tool-code registration for every refusal were not re-derived line-by-line; they are referenced
   by the docs and were checked only where a finding depends on them.

## Deliverables in this folder

- `README.md` — index, persona, stage verdicts, severity counts, resolved summary, overall verdict.
- `01-orientation.md` … `07-profit.md` — one document per prompt §3 stage, each with an evidence
  matrix and the complete trace.
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive/negative regressions,
  resolved-since-prior-audit subsection.
- `verification.md` — this record.
