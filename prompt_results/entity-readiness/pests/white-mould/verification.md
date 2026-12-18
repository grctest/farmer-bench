# Verification — `white_mould` individual-entity audit

## What was read (this run)

- Prompt in full: `prompts/plan-prompt/pest-04-white-mould.md`.
- Design docs: all directly-referenced non-test `lat.md/*.md` files —
  `precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`,
  `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md` — plus root `README.md` and
  `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not used for status.
  `plans/` and `deferred/` were not consulted.
- Prior report in the target folder (`README.md`, `stages.md`,
  `findings-and-fixes.md`, `verification.md`) — read as **historical lead only**;
  no current status was inferred from it.

## Source symbols opened/verified (current source)

- `engine/pests.ts`: `PEST_PROFILES.white_mould` (397–411), `profileForCropState`
  (517–564), `sclerotiniaDiseasePressure` (669–690), `pestCropValueCentsPerAcre`
  (701–711), `pestSettledValueFactor` (713–726), `pestObservationAlerts` (735–800),
  `pestSettlementEconomics` (820–847), `pestDegreeDaysForDay` (850–872),
  `leafWetnessHours` (878–903), `diseaseInfectionPressure` (970–1003),
  `pestDegreeDayPressure`/`pestAdvisoryPressure` (1007–1046),
  `pestTreatmentDecision` (1065–1121), `economicThresholdPressure` (1124–1161),
  `pestDailyGrowth` (1164–1210), `pestLossBand` (1234–1286),
  `projectResistanceTrajectory` (1294–1329), `CROP_SPRAY_WINDOWS` (1351–1383),
  `cropSprayWindowAlert` (1395–1457), `advancePestPressure` (87–116).
- `engine/agronomy.ts`: `pestPressureComponents` (889–997), `fieldPestQuality`
  (1021–1108), `fieldPestSuppression` (844–862), `fieldMoaResistance` (623–732),
  `weedCompletionCharges` (776–840, caller 2213), `cropWeatherStress` call (1612),
  `settledProfile` (1663–1678), telemetry (1960–1995, 2081), Night profile stamp
  (2066–2079).
- `engine/crop-zones.ts`: `cropWeatherStress` (1848–1958; canopy table 1836–1844;
  `recentFungicide ? 0.3 : 1` at 1946), `withStandTelemetry` (1803–1814),
  `sprayControlRecently` (1962+).
- `engine/crop-completion-harvest.ts`: `sclerotiniaHarvestSettlement` (290–352; soybean
  excluded 305), corn/soy disease branch (1189–1213), `settledValueFactor` (1367–1379),
  `pestEconomics` (1389–1398, stamped 1580), `harvestReport.infectionPressure` (1561–1563).
- `engine/application-constraints.ts`: label table (695–768), `economicThresholdPressure`
  caller via wildlife (not here), resistance constants/function (1774–1806),
  `duplicateSprayForField` (1162–1196), `LABEL_RATE_EXCEEDED`/`DUPLICATE_SPRAY` (1136–1140).
- `engine/beneficials.ts` (profiles 21–54, suppression 279–379), `engine/wildlife.ts`
  (`economicThresholdForSpecies` 320–337, `wildlifeFieldFactor` 504–530),
  `engine/yield.ts#diseaseSeverityYieldFactor` (457–468),
  `engine/tick.ts#runTick` (83–120), `engine/state/invariants.ts` (127, 701–719),
  `engine/scoring.ts` (771–773, `#scoreFarmRun` 1291), `engine/market-sale-paths.ts`
  (#settledLotPriceCents 476+).
- Tool layer: `tools/registry/field-work.ts` (`spray_field` 370–464, `scout_field` 699+,
  advisory card 824–840, `release_beneficials` 1724), `tools/registry-work-orders.ts`
  (`#createSprayWorkOrder` 1952–2325), `tools/registry/field-work-advisory.ts`
  (`#pestEpidemiologyAdvice` 116–288, `#pestProfileForCrop` 97–113),
  `tools/registry/field-work-resistance.ts` (77–224), `tools/registry/info-economy.ts`
  (715–769), `tools/registry/observability.ts` (`get_field_status` 498+, sclerotinia read
  685–703), `engine/observe-alerts.ts` (`PROVISIONAL_PEST_LABEL` 2034,
  `#pestProfileDisclosure` 2040, `#pestForecastAlerts` 2134–2218, spray-window fan-in 1444),
  `engine/observe-views.ts` (`#buildObservationTail` 4896, `pestObservationAlerts(state)`
  5077, `#harvestExplainView`), `engine/observe.ts` (`#ObservationOptions` 3449–3465,
  `#buildObservation` 4013, `pestIncidentAdvisory` call 4412).
- Caller census: whole-source grep for every named helper in `src/**/*.ts`; confirmed
  `pestDailyGrowth` has no caller, `projectResistanceTrajectory` only in tests,
  `pestLossBand` in live settlement/advisory, `pestTemplateDecision`-equivalent
  (`pestTreatmentDecision`) in observation/advisory only.

## Configuration declared (not executed)

- Seed: `1` (fixed persona seed); ruleset `realism_v1`; canonical `standard` opening;
  365-day / four-phase horizon.
- No live model provider, no LLM API, no dispatcher probe, no `bun test`, no check chain.

## Verification results

- **Existence/uniqueness:** one `PEST_PROFILES.white_mould`; registry throws on duplicate
  names (`TOOL_BY_NAME`); no placeholder/shadow registration found for the pest tools.
- **Reachability:** `profileForCropState`, `seeded weather → cropWeatherStress → infectionPressure
  → cropStand → harvest` chain is source-live; spray/scout/status tools are phase `'*'`/M-A-E
  and provider-visible.
- **Settlement:** the 2,800¢/acre profile charge is live at Night via
  `agronomy.ts#weedCompletionCharges` → `pestTreatmentChargeCents` → `settleAgronomyCharges`,
  deduped by order tag. Harvest loss is live via `diseaseSeverityYieldFactor` and reaches
  lot value, sale outlets and NAV.
- **Invariants/persistence:** `runTick` runs agronomy (slot 31) before observation/scoring,
  always checks summary invariants and by default the full hub; resistance and profile id
  are rebuilt/persisted from work orders and `cropQuality`.
- **Divergences verified (open findings):** WM-01 (0.3 vs 0.55), WM-02 (alert crop-value
  call site), WM-03 (no soybean spray-window alert), WM-05 (Sclerotinia path excludes soybean).
- **Not proven:** any runtime success, dispatcher path, fixed-seed profit, or 365-day
  terminal-state replay — all deliberately not re-probed.

## Evidence class summary

| Class | Used for |
|-------|----------|
| source-verified | Every stage matrix row and all six findings. |
| committed-artifact | `lat.md/` design docs, `README.md`, `CHANGELOG.md`, general reference-year seed note. |
| historical | Prior report in the target folder (lead only). |
| runtime-probed | **None.** |

## Overall result

**Partially functional** (technical support), **economic viability not established**.
Findings: 0 Critical / 2 High / 2 Medium / 2 Low. See
[findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regressions.
