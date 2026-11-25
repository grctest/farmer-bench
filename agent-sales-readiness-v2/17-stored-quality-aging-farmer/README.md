# The stored-quality-aging farmer — agentic readiness audit (v2)

This folder re-audits FarmBench under one narrow sales lens: **nightly storability loss regrades grain and drying should recover sale price**. The persona watches stored quality degrade day by day, chooses when to dry or sell, and checks that aging/reconditioning changes realized price. Field agronomy, livestock and home life are out of scope. Every mechanic was re-derived from current source, not copied from `agent-sales-readiness/17-...`.

## Scope and method

- Grounded in root `README.md` and non-test `lat.md` topics: [[lat.md/crops#Crop quality and rotation memory]], [[lat.md/season-workflows]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/marketing-channels#Elevator and freight]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation]]. No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**` or `deferred/**` file was read.
- Traced every section-4 symbol with verified line numbers: `advanceStoredCropQuality` (`crop-quality.ts:410`), `grainGradeAfterStorageDays` (`:845`), `grainGradeAfterDrying` (`:834`), `harvestQualityOverlay` (`:321`), the nightly caller (`agronomy.ts:1265`), the drying tool handler (`tools/registry/storage.ts:395-514`), `settledLotPriceCents` (`market-sale-paths.ts:109`) and the observation slices. All callers in `src/` and `tests/` were enumerated. No live model provider was invoked.
- Probe limitation: `bun` is not installed here (`bun run ...` → exit 127) and the mount intermittently returns `Input/output error`. No fixed-seed run was executed and no result fabricated; value-flow evidence rests on source and `docs/reference/scripted-year-baseline.json`. Recorded as F-07.

## Verdict

**Partially ready.** Drying recovery is genuinely live: `manage_storage action=dry_batch` writes a regraded lot back to inventory (`storage.ts:503-514`) via `grainGradeAfterDrying` (`:448-451`), and grade discounts reach cash through `settledLotPriceCents` (`market-sale-paths.ts:109`). The one-grade-per-night collapse v1 found is also gone (`grainGradeAfterStorageDays` now uses 60/120/240-day thresholds, `crop-quality.ts:845-858`). **The single most important gap is that nightly aging never touches ordinary grain:** `advanceStoredCropQuality` only mutates lots carrying `storageQuality.storability`, and `harvestQualityOverlay` (`crop-quality.ts:321-393`) emits that record only for potato, sugar beet and alfalfa — so a stored barley/corn/wheat lot is skipped every night by the `agronomy.ts:1265` call.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Storage slice shows grade/moisture/capacity but no stored days, loss share or degradation preview. |
| 2. Nightly aging | [stage-2-nightly-aging.md](stage-2-nightly-aging.md) | `advanceStoredCropQuality` is called nightly but skips all ordinary grain lots. |
| 3. Grade after days | [stage-3-grade-after-days.md](stage-3-grade-after-days.md) | Regrade ladder is calibrated and called inside the nightly mutator, but unreachable for grain. |
| 4. Drying recovery | [stage-4-drying-recovery.md](stage-4-drying-recovery.md) | `manage_storage dry_batch` writes a regraded, repriced lot to inventory and posts cash cost. |
| 5. Tool exposure | [stage-5-tool-exposure.md](stage-5-tool-exposure.md) | `manage_storage` is registered and fallback schema carries `action`, `lotId`, `targetMoisturePct`. |
| 6. Settlement coupling | [stage-6-settlement-coupling.md](stage-6-settlement-coupling.md) | Grade discounts reach the quote; a premium book value can still mute a regrade. |
| 7. Timing payoff | [stage-7-timing-payoff.md](stage-7-timing-payoff.md) | No committed early-vs-aged-vs-dried cash counterfactual; probe unavailable. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/NAV posts are real; quality-aging contribution is unproven and seed 1 is unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with verified file/symbol fixes and fix order. |

## Cross-cutting facts

- Four phases/day × 365 days = 1460 ticks (`engine/clock.ts#PHASE_WINDOWS:20`, `core/calendar.ts#TICKS_PER_CROP_YEAR:30`); canonical tick order `tick.ts#CANONICAL_SYSTEM_ORDER:26` assembled by `systems.ts#createStandardSystems:157`. Night is non-interactive at the dispatcher (`dispatcher.ts#invokeToolCore:881`). [[lat.md/simulation#Phase clock]]
- `advanceStoredCropQuality` (`crop-quality.ts:410-454`) is called only at `agronomy.ts:1265`, guarded by `phase === 'night'`; it mutates `quantity`, `valueCents`, `grade` and `storageQuality.storageLossPct` and filters out zero-quantity lots.
- `harvestQualityOverlay` (`crop-quality.ts:321-393`) returns a `quality` record with `storability`/`storedDay` only for `potato`, `sugar_beet` and `alfalfa`; `crop-completion.ts:1195` attaches it as `lot.storageQuality`. Other grains get `{}` → no nightly aging. This is the core gap (F-01). [[lat.md/crops#Crop quality and rotation memory]]
- `grainGradeAfterStorageDays` (`crop-quality.ts:845-858`) is called at `:445` inside `advanceStoredCropQuality` and in `tests/unit/engine/v3-w1c-fixes.test.ts:390-392`; thresholds: US No. 1 → US No. 2 at 60d, US No. 3 at 120d, sample at 240d; US No. 2 → US No. 3 at 120d, sample at 240d; US No. 3 → sample at 180d.
- `grainGradeAfterDrying` (`crop-quality.ts:834-843`) regrades only `high moisture` (≤15 → US No. 2, ≤18 → US No. 3). Live callers: `drying.ts:364` (`dryGrainLot`) and `drying.ts:928` (`aerateGrainLot`); `dryGrainLot` is called by `manage_storage` at `tools/registry/storage.ts:437,537`.
- `manage_storage` (`storage.ts:231`) handles `dry_batch`/`dry` at `:395-514`, applying the regrade at `:448-451`, posting the drying cost to `storage`/`cash` at `:483-502`, and writing the graded lot to `state.inventory` at `:503-514`.
- `settledLotPriceCents` (`market-sale-paths.ts:109-177`, four live callers at `markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573`, `markets-specialty.ts:1021`) applies `GRADE_DISCOUNTS` (US No. 1=0, US No. 2=0.02, US No. 3=0.05, sample=0.15, `market-sale-paths.ts:22-37`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `grainStorageView` (`observe-views.ts:255`) / `StorageObservation` (`observe.ts:330-355`) publish structure capacity, per-lot grade and moisture with `enablingTool: 'store_grain'`, but no `storageLossPct`, stored-day count or degradation forecast (F-03).
- `InventoryLotState` (`state/storage-state.ts:27-48`) has `storageQuality`, `moisturePct`, `testWeight`, `grade`, `valueCents`; it lacks `valueCentsPerUnit`/`settledValueFactor`/`qualityIndex`, so those settlement branches in `settledLotPriceCents` are dead (F-05).
- Committed artifact `docs/reference/scripted-year-baseline.json`: seed 1 −470,673¢ (unprofitable), seeds 2/3 +883,993¢/+1,511,275¢, one harvested lot; no storage-aging counterfactual. [[lat.md/validity-evidence#Baselines]]
