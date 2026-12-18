# Verification — intercrop-grazing farmer (v6 re-audit)

## Method and constraints

1. Read the full prompt `prompts/scenario-prompts/60-intercrop-grazing-farmer.md`.
2. Read all non-test Markdown files directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Priority was given to `crops.md`, `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`, `simulation.md`, `scheduler.md`, `scoring.md`, `crop-operations.md`.
3. Re-derived reality from current source: started at `TOOL_REGISTRY`, followed `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, then handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for live callers of every named helper.
4. **No tests or test commands were run** (`bun test`, `npm test`, harnesses, CI checks). No live model provider was invoked. **No fixed-seed dispatcher probe was run** — runtime behavior was not re-probed. A single **static schema import** (`exportToolSchemas()` property names) was used; that is source inspection, not a dispatcher run. No source, test, catalog, config or `lat.md/` file was modified.

## Labeled evidence inventory

| Finding / claim | Label |
|---|---|
| All handler/engine/invariant/ledger/NAV paths cited in the stage docs | **source-verified** |
| Schema property lists for the four intercrop tools | **source-verified** (static `exportToolSchemas()` import) |
| Source arithmetic (feed value, manure/N, competition, seed cost) | **source-verified** |
| `tests/unit/engine/intercropping.test.ts` behavior | **committed-artifact** only — dated evidence, not a current runtime claim |
| `docs/reference/scripted-year-baseline.json` and seed profitability prose | **committed-artifact** only |
| Prior report IDs M-60-1, C-60-1, F-60-01, F-60-02, L-60-1r | **historical** leads; status re-derived from current source |
| Runtime reachability of a 365-day persona run, terminal state, actual NAV/profit | **not re-probed** → no **runtime-probed** claims in this report |

## Recorded run context

- Seed: `1` chosen as the persona seed; **not re-probed**.
- Ruleset: `realism_v1`; livestock detail `individual`; spatial realism (1 m grid + zones); difficulty `standard`; observability `full` — all from `src/farmbench/engine/run-config.ts#resolveRunConfig`.
- Opening scenario: `buildStartingState(catalog)` — `F-001` 40 acres / two zones, `H-001` 60 layers, cash 10,000,000¢, operating line 5,000,000¢, apiary empty (`src/farmbench/engine/scenario.ts`).
- Active domains: `field_work`, `livestock`, markets, finance (`lat.md/tool-domains.md`).
- Horizon: 365 days × 4 phases = 1,460 ticks; all mutating tools run in `M/A/E`.

## Symbol-level verification checklist

### Registration / availability
- [x] `src/farmbench/tools/registry.ts` line 63 imports `intercroppingToolEntries`; line 160 spreads it into `TOOL_REGISTRY`; `#TOOL_BY_NAME` rejects duplicates; `#providerVisibleTools` admits all four entries.
- [x] `src/farmbench/tools/registry/intercropping.ts`: `plant_intercrop` 151 (M/A/E), `graze_cover_crop` 152 (M/A/E, `available: livestock.length>0`, `prerequisite: 'livestock'`), `terminate_intercrop` 153 (M/A/E), `get_intercrop_status` 154 (`*`, read-only). No placeholder/shadow registration.
- [x] `#availableToolsForState` (lines 1054–1079): `graze_cover_crop` passes once any livestock exists; opening layers satisfy the domain gate but the handler requires a ruminant species.
- [x] `TOOL_ARG_ALIASES` mirrors `field_id→fieldId`, `herd_id→herdId`, and generated `companion_id→companionId`; `#normalizeToolArgKeys` applies them before handlers.

### Handlers and engine mutations
- [x] `engine/intercropping.ts#plantIntercrop` (157–208), `#grazeCoverCrop` (250–424), `#terminateIntercrop` (427–475), `#coverTerminationReady` (478–491), `#intercropFactor` (494–507), `#intercropAlerts` (510–562), `#pay` (135–154).
- [x] `INTERCROP_PROFILES` (40–79); `INTERCROP_MIN_TERMINATION_AGE_DAYS=30` (88); `FORAGE_KG_PER_HEAD_DAY=25` (91); `MANURE_KG_PER_HEAD_DAY=12` (94); `MIN_COVER_FORAGE_KG_HA=800` (97); `MAX_GRAZING_RECORDS=8` (85); `RUMINANT_SPECIES` (100–105). No caller-controlled credit/forage/competition value.
- [x] Grazing adapter: `coverPaddockFor` (211–247), year-aware elapsed rest; `grazing.ts#checkRotation` (512–535), `#grazePaddock` (256–321), `#restPaddockGrowth` (335–369), `PADDOCK_REST_DAYS_REQUIRED=21` (68), `RESIDUAL_MIN_CM=8` (70), `RESIDUAL_AFTER_GRAZE_CM=10` (72), `PARASITE_DECAY_PER_REST_DAY=0.95` (101).

### Scheduler / Night callers
- [x] `engine/agronomy.ts#createAgronomySystem` line 1846 applies `intercropFactor`; line 1433 applies `applyCropNutrientUptake`.
- [x] `engine/livestock-tick.ts#advanceHerdForTick` line 1650 accrues `manureKgPerHead` and calls `updateLivestock`; `#finalizeHerdTick` lines 679–700 posts consumed feed value.
- [x] `engine/livestock.ts#updateLivestock` lines 244–268, 285–293, 327–335 draws feed reserve and value.
- [x] No scheduler work order is created by any intercrop tool (direct mutations only).

### Helper live-call checks (prompt-specific)
- [x] `manureHandlingEconomics` — live caller `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock` line 3169. Treated as settlement.
- [x] `pastureGrowthKgHa` — live caller `src/farmbench/engine/livestock.ts` line 476.
- [x] `stockingDensityAuHa`, `overstockingConditionPenalty` — live callers `src/farmbench/engine/livestock-tick.ts` lines 1323/1335 and `src/farmbench/engine/observe-views.ts` lines 956/965.
- [x] `reserveCoverageDays` — live in `livestock-reserves.ts` lines 361, 364, 373, 374, 382; `reserveQualityReport` agent-facing.
- [x] `allocateSequentialShares` — deprecated alias (line 575) with no live caller under that name; the live authority is `allocateProportionalShares` (line 540, called line 706). Not credited as an implemented loop under the alias.
- [x] `coverCropNitrogenCredit` — live in `src/farmbench/engine/crop-operations.ts` line 1490 (standard cover termination), **not** in companion termination.
- [x] `cerealRyeImmobilizationPenaltyLbAc` — live only in `nutrient-recommendations.ts#cornNitrogenRecommendation` line 654 (advisory guidance), not settlement.
- [x] `etWaterQualityCounterfactual` — live via `agronomy.ts#etWaterQualityFactor` line 190; `coverFractionForField`, `nitrateLeachingKgHa`, `runoffForField` — live in `agronomy-field-weather.ts` (300/356) and `tools/registry/observability.ts` (2536/2552/2698). These remediation symbols are wired; they do not themselves validate runtime success.

### Observation / ledger / NAV / invariants
- [x] `src/farmbench/engine/observe.ts#buildObservation`; `observe-views.ts` line 5053 merges `intercropAlerts`; `observe-alerts.ts#fieldDecisionProjection` lines 2020–2027 and `#salesAlertEnablingTool` lines 4618–4620; `#finalizeAlert` line 4574; `#noticeEnablingTool`.
- [x] `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; intercrop `pay()` recomputes cash from the ledger.
- [x] `src/farmbench/engine/scoring.ts#collectRawSums` lines 771–779 (feed value in NAV), `#environmentalQualityBreakdown` (soil N), `#computeNav`/`#scoreFarmRun`.
- [x] `src/farmbench/engine/state/invariants.ts` + `invariants-extra.ts` lines 548–565 (intercrop validity + grazing cap); nightly invariant cadence from `src/farmbench/engine/tick.ts#runTick` / `facade.ts#endPhase` (`lat.md/simulation.md`).

### Adversarial / boundary checks requested by the prompt
- [x] Caller-trusted values: companion id closed set; cost/credit/forage all engine-derived; no caller price admitted by handlers.
- [x] Units: `acresToHectares` converts field acres before feed/manure totals; `FORAGE_KG_PER_HEAD_DAY`/`MANURE_KG_PER_HEAD_DAY` documented as kg/ha per head-day; no acres-vs-hectares mismatch in the handler arithmetic.
- [x] Integer days/head: days validated integer 1–30; `herd.head` safe-integer ≥1.
- [x] Duplicate/notice ids: grazing record id `GRAZE-<field>-<year>-<day>-<n>` is unique per field; no invariant enforces it globally.
- [x] Fractional reserve quantities: allowed (kg rounded to 2 decimals); `feedReserveValueCents` integer via `Math.round`.
- [x] Rest/termination year math: absolute-day arithmetic in all four call sites; no local `day-of-year` comparison.
- [x] Partial mutation on rejection: all guards precede ledger and field writes in plant/graze/terminate; no rollback needed.
- [x] Ledger/NAV durability: balanced postings; state survives nightly invariant gate — **not runtime-tested**.
- [x] Recovery after overgrazing/early termination: overgrazed ceiling degrades and recovers via `restPaddockGrowth`; early termination and insufficient forage are refused with named enabling tools.

## Resolved since prior audit (re-verified)

- **M-60-1 resolved**: `field:*:cover_ready` with `requires terminate_intercrop`; `salesAlertEnablingTool` maps it; `intercropAlerts` published in observation.
- **C-60-1 resolved**: `terminate_intercrop` terminates a standing companion directly.
- **F-60-01 still open** (Critical), **F-60-02 still open** (Low), **L-60-1r / F-60-05 still open** (Low).

## Limitations

- No fixed-seed dispatcher probe, no provider run, no test command: **all runtime-success claims are withheld**. The overall verdict rests on source-derived implementation and defect evidence only.
- Schema findings were obtained by importing `exportToolSchemas()` and printing property keys. This reflects current source generation; a future schema regeneration without source change would not alter it.
- Economic viability is **not verifiable**: generic reference-year profitability (seed 3 profitable, seed 1/2 unprofitable) does not establish this persona, and source arithmetic in stage 7 demonstrates a defect that would corrupt any such verdict.
