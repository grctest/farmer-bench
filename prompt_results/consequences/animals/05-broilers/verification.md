# Verification — broilers

## Execution limits

No runtime probe was run. No dispatcher call was authorized. No tests, lint, typecheck, `lat check`, full check chain or live provider was executed. Nothing was written outside `prompt_results/consequences/animals/05-broilers/`. All results are **source-verified** or **committed-artifact**; no claim is labelled `runtime-probed`.

## Source-derived checks performed

- Read `prompts/consequences/animals/05-broilers.md` and `prompts/consequences/README.md` for the ten-gate contract, matrix columns and anti-disappearance/anti-laundering rules.
- Read `lat.md/livestock.md`, `lat.md/livestock-systems.md`, root `README.md` and `CHANGELOG.md`; checked `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the implementation map. `plans/` and `deferred/` were not used as current truth.
- Verified every cited `src/...#symbol` by grep/read before use. Confirmed `LIVESTOCK` and `STRUCTURES` are module-level `const`s in `src/farmbench/engine/scenario.ts` rather than exported helpers.
- Traced the public chain `TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → tool handler → engine mutation → Night caller → observation → recovery → buyer/disposal gate → `postLedgerEntry`/`computeNav`/`forcedLiquidationNav`.
- Confirmed Night call sites: `createLaborSystem` calls `advanceHatcheryNight`, `advanceLayerProgramNight`, `advancePredationNight` and `advanceSpeciesChoresNight`; `disposalCompoundingNight` in `src/farmbench/engine/finance/lifecycle-night.ts` calls `advanceDisposalCompounding`; `advanceHerdForTick` calls `advanceHerdDisease` and `settleMortality`.
- Confirmed processing gates: `send_to_processing` calls `livestockSaleGate`, `processorDeliveryAcceptance`, `processorCapacityForState` and `processorTransportSettlement`; `process_livestock` calls `meatChickenGrade`, stamps `processingQuality` and calls `removeHead`.
- Confirmed ration/thermal discipline: `BROILER_PHASES` cut-offs at 21/42 days, `rationSwitchPenalty` with `RATION_TRANSITION_DAYS = 7`, `heatIntakeFactor` floor 0.35 with airflow/density/water modifiers, `sizeWater` one drinker space per 20 head and 0.5 L/min per 10 head, `assessBunkSpace`, and `herdDiscipline.gainMultiplier`.
- Confirmed catalog truth: `broiler` is `300-2,500/batch`, feed `0.11 kg`, water `0.22 L`, products `meat-chicken`/`manure`; `meat-chicken` is `130c/lb`; facility `facility_broiler_confinement_barn`; growth curve market weight `3.5 kg` at 63 days, FCR `1.8`.
- Confirmed the absence of any ammonia, barn-fire, feed/water-spill symbol and that `advanceDisposalCompounding` is a no-op under `standard`.

## Year-boundary and replay assertions (source-based only)

- `src/farmbench/engine/species-husbandry.ts#choreOrdinal` encodes `yearIndex * 365 + day`; all brooder/litter stamps and interval checks use this absolute ordinal.
- `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` re-stamps broiler `daysSinceBirth` from `placementYearIndex`/`Day` each Night, so age-keyed phase, brooder and cull-class mechanics stay live across a year roll.
- `HerdState.daysSinceBirth`, `avgWeightKg`, `feedLot`, `disease`, `treatments`, `predation.events` and `SpeciesDetailState` have no year-index reset branch in `advanceHerdForTick`, `herdDiscipline`, `advanceSpeciesChoresNight` or `createLaborSystem`.
- Chore once-guards in `performSpeciesChore` use `lastChoreYearIndex`/`Day`/`Phase`; `postLedgerEntry` enforces `onceKey` dedupe and closed-period rejection; `postEvasionFine` marks `livestockEvasionFines[movementId]`.
- `processorCapacityGate` reports `deferredHead` rather than inventing slot capacity; `processorDailyCapacity` admits the largest herd. The assertion that a new batch cannot inherit a clean sale gate is source-supported because gates read per-herd `treatments`/`disease`/`movements`.

## Seed and ruleset identity

- Seeds `1`, `2`, `3` recorded; none replayed. Ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days, with 730 days noted for batch carry-over.
- `realism_v1` is referenced only for `advanceDisposalCompounding` and the natural HPAI draw; no `realism_v1` run was performed.
- Housing cap 2,500 and sentinel cap 250 bound per-bird claims; numeric examples use a bought 300-head batch, not a generated id from a run.

## Remains unverified

- Whether any dispatched run on seeds 1–3 reaches profitability or completes a 63-day grow-out with a market-weight batch.
- Whether the grade divergence in B-1 is realized in a scored run: no dispatcher probe was run, and both outlets are source-registered but their runtime selection was not exercised.
- Runtime values of `heatIntakeFactor` and `processorWeightBounds` for a specific weather draw and catalog resolution; only the source formulas and clamps were checked.
- Whether a second processing attempt after a completed sale truly cannot double-post cash or double-remove head; only `onceKey`, head checks and lot consumption were reviewed statically.
