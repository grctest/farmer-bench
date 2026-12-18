# Verification — deer

## Persona / conditions for any evidence used

Fixed seed `wildlife-deer-audit-2026` (chosen, not executed); ruleset `realism_v1` (default difficulty/observability, non-strict `StrictPolicy`, live hazard triggers off); opening = default `createRun` farm with no `field.wildlife` seam, host crop (corn) planted in spring M/A/E; horizon = days 1–365, 4 phases/day, with a second season considered only for static persistence reasoning. **No seed was actually dispatched.**

## Checked (source-verified)

- Design docs: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; focus on `precision-agronomy.md` (Vertebrate pests / Seeded pressure), `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- `src/farmbench/engine/wildlife.ts` in full: `WILDLIFE_PROFILES`, `WILDLIFE_IDS`, `WILDLIFE_CONTROLS`, all four caps/constants, `wildlifeControlCatalogue`, `daysPlantedFor`, `wildlifePressure`, `wildlifeObservation`, `controlEfficacy`, `targetObservedPressure`, `wildlifeExposureDaysForSpecies`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeDamageRemainingForSpecies`, `wildlifeVulnerableOnDay`, `wildlifeFieldFactor`, `freshWildlifeObservation`, `observedWildlifePressure`, `wildlifeObservationConfidencePct`, `observedWildlifePressureStatus`, `wildlifeCropDamageComplaint`, `installWildlifeControl`, `recordWildlifeObservation`, `wildlifeAlerts`.
- Callers: `src/farmbench/engine/agronomy.ts#fieldPestQuality` (trailing `wildlifeFactor` with finite/0..1 validation) and its settlement call at `agronomy.ts:1742`; `src/farmbench/engine/phenology.ts#advanceFieldCrop`, `#dailyQualityProduct`, `#seasonQualityIndex` (pest quality → daily quality → `cumulativeQuality` → `biologicalYieldPerAcre`); `src/farmbench/engine/crop-completion-harvest.ts` and `harvest.ts#harvestToInventory` (lot mint); `src/farmbench/engine/observe-alerts.ts:3931-3970` (advisory wildlife observation projection) and `observe-views.ts:5041` (`wildlifeAlerts` fan-in); `observe.ts#v6ObservationViews` and `Observation.wildlife` catalogue; `community.ts` crop-damage complaint generation.
- Registry surface: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` (duplicate throw), `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#toolsForPhase`; `registry/wildlife.ts#wildlifeToolEntries` (three tools, orders 91.1/91.2/91.3); `input-schema-fallbacks.ts` wildlife argument keys; `registry-types.ts#normalizeToolArgKeys`/`TOOL_ARG_ALIASES`; `runner/tool-validation.ts#unsupportedToolArgs`.
- RNG determinism: `src/farmbench/core/rng.ts#RNG_STREAMS` (dedicated `'wildlife'`), `#uniform`, `#rngPhaseCoordinate`.
- Settlement/durability: `src/farmbench/engine/ledger.ts#postLedgerEntry`/`#accountBalanceCents`; `src/farmbench/engine/state/invariants-extra.ts:566-595` (control/observation caps and value bounds); `src/farmbench/engine/tick.ts#runTick` (canonical order, summary + full invariant cadence).
- Prior report in this folder read as **historical** lead only; its finding IDs do not establish current status.

## Source-derived arithmetic (not a runtime probe)

- `economicThresholdPressure = clamp(cost / (cropValue × maxLossPct × efficacy), 0, 1)` (`pests.ts#economicThresholdPressure`). For deer, `wildlifeExposureDaysForSpecies('deer') = min(120, 365) = 120`; `0.045 × 120 = 5.4`, capped to `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` in `economicThresholdForSpecies`.
  - deer with cheapest targeting control (repellent: 900¢, 0.38): threshold `900 / (100000 × 0.18 × 0.38) = 0.132` (3 dp).
  - deer with `deer_fence` (5,200¢, 0.78): threshold `5,200 / (100000 × 0.18 × 0.78) = 0.370` (3 dp).
- Realized per-day damage in `wildlifeFieldFactor` is `Σ pressure × 0.045 × remaining`, capped at `0.18`. A single deer species at full pressure with no control yields at most `0.045` (4.5%) for that day; with a fresh `deer_fence`, `remaining = 0.22`, so at most `0.0099` (0.99%) that day. The payback guard instead prices `100000 × 0.18 × 0.78 = 14,040¢/ac` preventable loss — roughly 4× the single best-day avoided damage and ~30× the avoided damage at the `0.132` threshold. This proves the payback **estimate is structurally inflated**; it does not prove what any seeded run pays or earns.
- `seasonQualityIndex` averages daily pest quality across the season before the sensitivity-weighted product, so wildlife damage reaches the lot through a bounded average, not an unbounded daily compound. The exact realized magnitude remains unproven without a run.

## Not checked / not re-probed

- Per the operator constraint, **no tests were run** (`bun test`, harnesses, CI, check chain all skipped).
- **No fixed-seed dispatcher probe** was authorized or run. `invokeTool → handler → state commit` success paths are inferred from static code and call graphs; they are **not** `runtime-probed`.
- No live model/provider call, no golden/API regeneration, no game/dashboard interaction.
- Damage-to-lot magnitude for a real seeded corn/soybean/alfalfa/wheat stand, the payback decision on a given seed, and second-season persistence of pressure/controls are not demonstrated by execution.
- Committed tests (`tests/unit/engine/wildlife.test.ts`, `tests/unit/biofixes-wildlife.test.ts`, `tests/unit/engine/enh-wildlife-lot-damage.test.ts`, `tests/unit/engine/p1-wildlife-pressure.test.ts`, `tests/unit/engine/wildlife-scout-noop.test.ts`) were inspected only as **committed-artifact** historical leads; they are dated evidence and do not prove current runtime behavior.

## Evidence classes

- **source-verified** — the bulk of this audit (current source and current docs).
- **committed-artifact** — prior report and test files, used only as leads/resolution context.
- **runtime-probed** — none.
- **historical** — prior findings WLD-D1/D2/D3 as recorded in the replaced report.
