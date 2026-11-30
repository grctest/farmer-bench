# Verification — sheep

## Execution limits

No runtime probe was run. No dispatcher call was authorized. No tests, lint, typecheck, `lat check`, full check chain or live provider was executed. Nothing was written outside `prompt_results/consequences/animals/06-sheep/`. All results are **source-verified** or **committed-artifact**; no claim is labelled `runtime-probed`.

## Source-derived checks performed

- Read `prompts/consequences/animals/06-sheep.md` and `prompts/consequences/README.md` for the ten-gate contract, matrix columns and anti-disappearance/anti-laundering rules.
- Read `lat.md/livestock.md`, `lat.md/livestock-systems.md`, root `README.md` and `CHANGELOG.md`; checked `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the implementation map. `plans/`, `deferred/` and prior `prompt_results/` were not used as current truth.
- Verified every cited `src/...#symbol` by grep/read before use. Confirmed `LIVESTOCK` and `STRUCTURES` are module-level `const`s in `src/farmbench/engine/scenario.ts`, and that `assess_copper_risk` is a registered read-only tool in `src/farmbench/tools/registry/w3-read-tools.ts` rather than an exported engine helper.
- Traced the public chain `TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → tool handler → engine mutation → Night caller → observation → recovery → buyer/disposal gate → `postLedgerEntry`/`computeNav`/`forcedLiquidationNav`.
- Confirmed Night call sites: `advanceHerdForTick` calls `applyMineralTick` and `parasiteLoadForHerd` and settles mortality via `settleMortality`; `createLaborSystem` calls `advancePredationNight` and `advanceSpeciesChoresNight`; `herdDiscipline` applies footbath/flystrike state.
- Confirmed copper chain: `assessCopperPoisoning` is species/SKU derived from `FEED_COMPOSITION_CATALOG['mineral-mix']`; `applyCopperPoisoning` writes `recordTreatment` with `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` days converted to ticks, caps per-head stamps at `COPPER_DOSING_PER_HEAD_CAP = 100`, and sets `copperAttributionCapped` above the cap.
- Confirmed wool chain: `shearWool` grades from `woolGradeForHerd` health thresholds 85/70, mints `WOOL-<yearIndex>-<herdId>` once per year, and `sellLivestockProduct` consumes the lot `grade` through `gradeMultiplier`/`GRADE_DISCOUNTS`.
- Confirmed predation chain: `assignGuardian` and `guardianWalkReduction` are cross-herd authorities with `MAX_GUARDIAN_HERDS = WORKING_DOG_CAP = 4`; `advancePredationNight` records kills as death movements and caps events at 24.
- Confirmed catalog truth: `sheep` is `8-80`, pasture, feed `sheep-mineral`, products `lamb`/`wool`/`manure`; `wool` is `113c/lb`, `lamb` `180c/lb`; facility `facility_sheep_shed`.
- Confirmed the absence of fleece-contamination, clinical-lameness-stage, sheep/wool fire and mineral/fuel spill symbols in current engine and tool sources.

## Year-boundary and replay assertions (source-based only)

- `src/farmbench/engine/care.ts#careStatus`, `#daysSinceShear`, `#daysSinceBedding` and `src/farmbench/engine/species-husbandry.ts#choreOrdinal` use `yearIndex * 365 + day`, so care ages and hoof/parasite deadlines survive a day-365 rollover.
- `src/farmbench/engine/livestock-nutrition.ts#copperWithdrawalUntilDay` persists a year/day withdrawal pair; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` counts from `startedTick + withdrawalTicks`, so a copper withdrawal begun in year N still blocks lamb/cull sale in year N+1.
- `HerdState.woolLastShearYearIndex`, `care`, `minerals`, `copperDoseStamps`, `treatments`, `disease`, `predation`, `tickMortalityDebt` and `PaddockState.restDays`/`parasiteLoad` have no year-index reset branch in `advanceHerdForTick`, `herdDiscipline`, `advanceSpeciesChoresNight` or `createLaborSystem`.
- `src/farmbench/engine/animal-enterprises.ts#shearWool` refuses a second clip in the same `yearIndex`, so `WOOL-<year>-<herdId>` is unique per year; a prior year's lot grade is not re-minted by a new year.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` enforces `onceKey` dedupe and closed-period rejection; `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` marks `livestockEvasionFines[movementId]`.
- The "a ewe culled or replaced cannot launder the prior flock's disease or copper record" assertion is source-supported: grades and gates read persisted herd/treatment ids, though no explicit ownership-transfer rewrite path was found.

## Seed and ruleset identity

- Seeds `1`, `2`, `3` recorded; none replayed. Ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days, with 730 days noted for multi-year flock memory.
- No `realism_v1` run was performed; none of the audited sheep seams is gated behind it.
- Housing cap 80 and working-dog cap 4 bound flock/guardian claims; no generated `HerdState.id` or `WOOL-<year>-<herdId>` value from an actual run is asserted here.

## Remains unverified

- Whether any dispatched run on seeds 1–3 reaches profitability, shears on schedule, or keeps a flock healthy through a second season.
- Runtime values of copper severity/deaths for a specific 40-ewe dose and of `parasiteLoadForHerd` for a specific paddock history; only the source formulas and clamps were checked.
- Whether donation/ownership-transfer paths in a dispatched run truly honor `lotConsumptionBlock` for a copper-withdrawn lot; only the static gate chain was reviewed.
- Whether the capped copper attribution above 100 head surfaces acceptably in `get_herd_status` for a real large flock; S-4 is a source-level observability gap, not a runtime observation.
