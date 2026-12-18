# Verification — gray_leaf_spot

## Read (source-first)

- Prompt in full: `prompts/plan-prompt/pest-03-gray-leaf-spot.md`.
- Design docs: all non-test Markdown directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), with depth on `precision-agronomy.md`,
  `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`,
  `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md`, `architecture.md`; plus root `README.md` and
  `CHANGELOG.md`. `plans/`, `deferred/` and `core_plans/` were **not** used to
  establish current status.
- Prior report in this folder: read only as a historical lead (IDs and probe
  hints). Its conclusions were not used as current evidence.
- Source reads (current): `engine/pests.ts` (full, 1–1457), `engine/agronomy.ts`
  (resistance, pressure, quality, charge call sites), `engine/crop-zones.ts`
  (`cropWeatherStress`, telemetry), `engine/crop-completion-harvest.ts`
  (disease branch, settlement economics, lot stamping), `engine/application-constraints.ts`
  (`resistanceFactorAfterSpray`, constants), `engine/beneficials.ts` (profiles,
  suppression), `engine/wildlife.ts` (economic threshold floor, field factor),
  `tools/registry/field-work-advisory.ts` (full), `tools/registry/field-work.ts`
  (`scout_field`, `spray_field`), `tools/registry/field-work-resistance.ts`,
  `tools/registry-work-orders.ts#createSprayWorkOrder`, `tools/registry.ts`
  (`TOOL_BY_NAME`, `providerVisibleTools`), `engine/crop-operations.ts`
  (spray settlement/calibration), `engine/spatial-nutrients-spray-health.ts`
  (zonal resistance), `engine/observe-views.ts`, `engine/observe-alerts.ts`,
  `engine/observe.ts`, `engine/tick.ts`, `engine/state/invariants.ts`,
  `engine/scoring.ts`, `engine/harvest-summary.ts`, `runner/dispatcher.ts`
  (via `tools.md`/`tool-domains.md` map).
- Caller search: a `src/**/*.ts` grep for every named helper
  (`advancePestPressure`, `pestDegreeDayPressure`, `pestDailyGrowth`,
  `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`,
  `pestSettlementEconomics`, `pestObservationAlerts`, `diseaseInfectionPressure`,
  `sclerotiniaDiseasePressure`, `fieldMoaResistance`, `resistanceFactorAfterSpray`,
  `beneficialSuppression`, `cropRelevantBeneficialSuppression`,
  `beneficialFieldFactor`, `wildlifeFieldFactor`, `economicThresholdPressure`,
  `pestCropValueCentsPerAcre`, `pestSettledValueFactor`, `profileForCropState`,
  `leafWetnessHours`) produced 178 matches and was triaged in stage 3.

## Configuration of evidence used

| Field | Value |
|---|---|
| Seed | `1` (declared; no dispatcher/provider run) |
| Ruleset | `realism_v1` (single ruleset; `run-config.ts#resolveRunConfig`) |
| Opening | canonical `standard` opening, corn/corn_early stand under GLS risk |
| Horizon | 365 days / one crop year / 4 phases per day |
| Probe | no fixed-seed dispatcher probe (operator authorization absent) |
| Tests | none run (`bun test` and all check chains explicitly excluded) |
| Live provider | none invoked |
| Source modification | none; only the four deliverable sets were written under `prompt_results/entity-readiness/pests/gray-leaf-spot/` |

## Evidence-class ledger

- **source-verified:** all stage claims, the caller map, the profile magnitudes,
  the pressure/settlement/resistance/observation/failure-mode traces, and every
  finding. Each claim carries an exact file/symbol anchor.
- **committed-artifact:** `docs/reference/scripted-year-baseline.json` (cited
  only to establish that no GLS economics lane exists), and the prior report in
  this folder (historical lead only).
- **runtime-probed:** none. No statement in these documents asserts that a
  dispatcher path succeeded or that a 365-day season reached terminal state.
- **historical:** stale audit premises listed under "Resolved since prior audit"
  in [findings-and-fixes.md](findings-and-fixes.md).

## Not done (explicit)

- No `bun test`, `npm test`, check chain, CI gate or live model provider.
- No fixed-seed public-dispatcher probe; runtime behavior was **not re-probed**.
  A source-only audit can establish the wired mechanics and the impossibility of
  certain gaps (e.g. no beneficial targets a disease, no GLS economics lane), but
  it cannot establish that a seeded run reaches terminal state or that treatment
  pays on a given seed.
- No changes to source, tests, catalogs, config or `lat.md/`.

## Material cross-checks

1. **Profile identity** — `pests.ts:382-396` matches the prompt exactly: disease,
   corn/corn_early, 10/30 °C, 480 DD, 12 h wetness, 3,000¢/acre, 0.65, 0.18.
2. **Wetness is live** — `crop-zones.ts#cropWeatherStress:1903-1946` feeds
   leaf-wetness-derived `infectionPressure` into persisted crop state on every
   agronomy tick; it is not merely the advisory `pestEpidemiologyAdvice` number.
3. **Advisory trap** — `pestDailyGrowth` and `projectResistanceTrajectory` have
   zero production callers; `pestDegreeDayPressure` has only read/advisory
   callers; `pestLossBand` settles; `pestTreatmentDecision` drives the alert.
4. **Settlement** — corn/corn_early disease loss reaches lot value/grade via
   `diseaseSeverityYieldFactor` (`crop-completion-harvest.ts:1189-1213`), with
   `pestSettlementEconomics` reported on the lot (`:1392`, `:1580`); the
   Sclerotinia leg is correctly not applicable to corn.
5. **Resistance** — `resistanceFactorAfterSpray` (trip 2, under-dose +0.15,
   tank mix +0.05) is live in `fieldMoaResistance` and the zonal spray-health
   path; `projectResistanceTrajectory` stays advisory-only.
6. **Failure modes** — specific, non-destructive codes with enabling tools were
   verified statically in `createSprayWorkOrder`, `sprayThresholdBlock` and the
   dispatcher guard chain; caller efficacy/cost never reach the live charge.

## Result

- **Overall: Partially functional.**
- **Technical support:** functional end-to-end in source, with 1 Medium and
  7 Low caveats (see [findings-and-fixes.md](findings-and-fixes.md)). All 10
  implemented stages have live callers; stage 11 is source-verified mechanics
  only.
- **Economic viability:** **not established**; not runtime-probed and no
  GLS-specific counterfactual lane in the committed artifact.
- Counts by severity: **0 Critical · 0 High · 1 Medium · 7 Low**.
