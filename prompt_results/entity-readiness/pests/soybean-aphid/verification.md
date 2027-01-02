# Verification

## Audit method

- Source-first read of the current working tree (2026-12-29 UTC).
- `lat.md/` docs read first: `precision-agronomy.md`, `crops.md`, `weather.md`,
  `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, plus root `README.md` and `CHANGELOG.md`.
- Every claim traced through: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `invokeTool` → handler → engine mutation → Night/scheduler →
  observation → ledger/scoring → invariants.
- No source, test, catalog, config or `lat.md` file was modified.
- No `bun test`, full check chain, or live model provider was run.
- No fixed-seed dispatcher probe was run (no operator authorization). Runtime behaviour is
  therefore **not** claimed.

## Evidence classes

| Class | Meaning | Used here? |
|---|---|---|
| source-verified | Directly read from the current source tree | Yes — every material claim |
| committed-artifact | Committed report/test output | No — not relied on |
| runtime-probed | Executed dispatcher probe | No |
| historical | Prior report | No — re-derived from source |

## Fixed-seed persona / scenario

The persona is a full 365-day soybean operator with aphid pressure. A concrete seed, ruleset,
opening scenario and horizon are **not recorded** because no dispatcher run was executed. Source
arithmetic (soybean catalog: `yield_ceiling = 70 bu/ac`, `base_price = 1,150 ¢/bu` → 80,500 ¢/acre)
is used only to bound expectations, and is labelled as such.

## Prompts / anchors resolved

| Anchor | Result |
|---|---|
| `pests.ts#PEST_PROFILES` → `soybean_aphid` | present at `src/farmbench/engine/pests.ts:354` |
| `pests.ts#pestDegreeDaysForDay` | present, `:882` |
| `pests.ts#leafWetnessHours` | present, `:910` |
| `pests.ts#diseaseInfectionPressure` | present, `:1002` (throws for non-disease, correct guard) |
| `pests.ts#pestDegreeDayPressure` | present, `:1039` — advisory/forecast only |
| `pests.ts#pestDailyGrowth` | present, `:1186` — zero production callers |
| `pests.ts#pestLossBand` | present, `:1256` — via `pestSettlementEconomics` |
| `pests.ts#projectResistanceTrajectory` | present, `:1308` — advisory desk read only |
| `pests.ts#pestTreatmentDecision` | present, `:1097` — live threshold alert/scout |
| `pests.ts#advancePestPressure` | present, `:87` — live via `agronomy.ts#pestPressureComponents` |
| `pests.ts#pestSettlementEconomics` | present, `:852` — harvest settlement |
| `pests.ts#pestSettledValueFactor` | present, `:727` — harvest/zone settlement |
| `pests.ts#pestCropValueCentsPerAcre` | present, `:715` — replaces flat proxy |
| `pests.ts#pestObservationAlerts` | present, `:749` — published in `observe-views.ts:7640` |
| `agronomy.ts#fieldMoaResistance` | present, `:627` — live same-mode resistance |
| `application-constraints.ts#resistanceFactorAfterSpray` | present, `:1814` |
| `beneficials.ts#beneficialSuppression` / `cropRelevantBeneficialSuppression` | present, `:489` / `:464` |
| `wildlife.ts#wildlifeFieldFactor` | present, `:595` |
| `crop-completion-harvest.ts#applyHarvestCompletion` | present |
| `crop-zones.ts#diseaseInfectionPressure` use | `:2086` |

No anchor cited by the prompt was missing. No 0-caller symbol was claimed as settlement.

## Cross-checks performed

1. **Duplicate registration** — `scout_field`, `spray_field`, `release_beneficials` each occur once
   in the registry (`field-work.ts:708`, `:348`, `:1876`). No shadow/placeholder entry.
2. **Provider schema** — `spray_field` uses `schemaWithExtraArgs` + `REQUIRED_TOOL_ARGS`
   (`field_id`, `product_id`, `rate_l_ac` alternatives); `release_beneficials` has
   `REQUIRED_TOOL_ARGS` (`fieldId`/`field_id`, `beneficialId`/`beneficial_id`); `scout_field` has no
   hand-written schema and gets `fallbackInputSchema` which carries `fieldId`/`zoneId` through
   `COMMON_TOOL_ARG_KEYS`.
3. **Availability** — all three are phase-gated (`scout_field: '*'`, `spray_field`/`release_beneficials`:
   `'M/A/E'`) and domain `field_work`; no state gate hides them on a planted soybean field.
4. **Caller-forged economics** — neither `spray_field` nor `release_beneficials` accepts caller
   efficacy or cost; charge comes from `treatmentProfileForGuild` / `BENEFICIAL_PROFILES`.
5. **Idempotency / duplicate** — `duplicateSprayForField` → `DUPLICATE_SPRAY`;
   `beneficialReleasedToday` → `DUPLICATE_RELEASE`; `weedCompletionCharges` uses ledger order tags
   (`weedChargeOrderTag`) so a completed spray is charged once.
6. **Harvest settlement** — `pestValueFactor` sits in the `settledValueFactor` product
   (`crop-completion-harvest.ts:1443-1463`) and `wall`-uses `diseasePressure`; see F-01.
7. **Zone path parity** — `crop-zone-commit.ts` repeats the same gating (F-09).
8. **Invariants** — `assertFieldChemicalState` bounds `fieldMoaResistance` in `[0,1]`
   (`invariants.ts:763`); `qualityAccumulator.pestQualitySum` is checked finite (F-1262).

## What remains unverified

- Actual dispatcher execution of a full aphid season (no authorization).
- Signed economics / NAV / `scoreFarmRun` output for a fixed seed.
- Whether a second-season resistance carryover run completes the year boundary without a harness
  fault (source suggests it does; not executed).

---

## Implementation verification (2027-01-02)

Commands run in the current tree (`/workspace/farmer-bench`), narrow and targeted only:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-soybean-aphid.test.ts` | 15 pass / 0 fail |
| `bun test tests/unit/engine/treatment-cost-authority.test.ts tests/unit/entity-readiness/pests-waterhemp.test.ts` | 20 pass / 0 fail |
| `bun test tests/unit/entity-readiness/pests-corn-rootworm.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` | 15 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts tests/unit/final-pest-pressure.test.ts` | 19 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` | 16 pass / 6 pre-existing failures (resale anchor, short-tank queue, winter exposure, strict-mode weather, prompt link) — unrelated to this work |
| `bunx biome check tests/unit/entity-readiness/pests-soybean-aphid.test.ts src/farmbench/engine/agronomy-spray-efficacy.ts` | clean (no errors) |
| `bunx biome check src/farmbench/engine/agronomy.ts src/farmbench/engine/pests.ts` | only pre-existing formatting errors from concurrent workers' edits |

Changed source files in this pass:
- `src/farmbench/engine/agronomy-spray-efficacy.ts` (`sprayEfficacyForField` applies the
  completion `washoffFactor` stamp) — F-03.
- `src/farmbench/engine/agronomy.ts` (`weedCompletionCharges` spray branch subtracts the
  already-expensed product value) — F-05.
- `src/farmbench/engine/pests.ts` (`pestObservationAlerts` `data` adds `cropValueCentsPerAcre`
  and `cropValueBasis`; the beneficial alert now carries the same `data` payload) — F-07.

Files that were already fixed in the shared tree before this pass and re-verified here:
`src/farmbench/engine/agronomy.ts#settledPestPressure`, `crop-completion-harvest.ts`,
`crop-zone-commit.ts`, `pests.ts#pestScoutingPressureComponents`, `pestSettledValueFactor`,
`pestForecastAlerts` (observe-alerts), `harvestExplainView` (observe-views),
`pestEpidemiologyAdvice` (field-work-advisory).

No golden / reference / API-manifest artifacts were regenerated. No full test suite, type check
sweep, or 365-day dispatcher run was executed.

Still not executed in this environment: a fixed-seed 365-day dispatcher probe (no model provider
and no operator authorization for a long sweep).
