# Verification — deer pressure audit

Re-verified against the current source and documentation tree on 2026-12-29.

## Scope and method

- Read the non-test Markdown under `lat.md/` (including `precision-agronomy.md`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`), plus root `README.md` and `CHANGELOG.md`.
- Re-derived current behavior from `src/` using direct file reads and `rg` searches.
- Traced the full flow for `deer`: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys`/`validateToolArgs` → `invokeTool`/`invokeToolCore` → `wildlifeToolEntries` → `wildlife.ts` handlers → ledger → tick agronomy/quality → harvest → observation → invariants.
- Did **not** run `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
- Did **not** modify `src/`, tests, catalogs, configuration or `lat.md/`.

## Anchors verified in current source

| Anchor | Present | Exported | Notes / evidence class |
|---|---|---|---|
| `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` | yes | yes | deer peak 210, spread 150, window 0–365, 0.045/animal-day; `source-verified` |
| `src/farmbench/engine/wildlife.ts#wildlifePressure` | yes | yes | `wildlife` stream, seasonal triangular band, 2 dp; `source-verified` |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | yes | yes | deer_fence/repellent values; `source-verified` |
| `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE` | yes | yes | 0.18; `source-verified` |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | yes | yes | 100,000; `source-verified` |
| `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_CONTROLS_PER_FIELD` | yes | yes | 4; `source-verified` |
| `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` | yes | yes | 12; `source-verified` |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` | yes | yes | 30; `source-verified` |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | returns 1 on absent seam or unplanted stand; called from agronomy; `source-verified` |
| `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` | yes | yes | single per-species threshold authority; `source-verified` |
| `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` | yes | yes | payback decision; `source-verified` |
| `src/farmbench/engine/wildlife.ts#installWildlifeControl` | yes | yes | cap/duplicate/cash/payback/ledger; `source-verified` |
| `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` | yes | yes | bounded observation; `source-verified` |
| `src/farmbench/engine/wildlife.ts#wildlifeObservation` | yes | yes | noisy bounded observation; `source-verified` |
| `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | yes | yes | fresh-only alerts; `source-verified` |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | threshold formula; `source-verified` |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | trailing wildlife factor; `source-verified` |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | calls `wildlifeFieldFactor` at field/zone; `source-verified` |
| `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` | yes | yes | three tools; `source-verified` |
| `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` | yes | yes | wildlife record bounds; `source-verified` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | invariant hub; `source-verified` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | top-level wildlife catalogue; `source-verified` |
| `src/farmbench/engine/observe-alerts.ts` per-field wildlife block | yes | n/a | noisy pressure, thresholds, controls, exact factor leak; `source-verified` |
| `src/farmbench/engine/spatial/grid-tick.ts` grid pest quality | yes | yes | omits wildlife (DEER-03); `source-verified` |

## Source files inspected

- `src/farmbench/engine/wildlife.ts`
- `src/farmbench/tools/registry/wildlife.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/spatial/grid-tick.ts`
- `src/farmbench/engine/state/field-state.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/core/rng.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/run-config.ts`

## Documentation references resolved

- `lat.md/precision-agronomy.md` — vertebrate pests, seeded pressure, economic threshold, wildlife catalogue, observation.
- `lat.md/crops.md` — yield/harvest quality and settlement.
- `lat.md/weather.md` — seeded weather/pest interaction context.
- `lat.md/enterprise-economics.md` — enterprise economics and soil grading context.
- `lat.md/finance-night.md` — Night ledger/settlement context.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — tool registration, schemas, availability, ignored-argument policy.
- `lat.md/state-model.md`, `lat.md/invariants.md` — state seams and invariant hub.
- `lat.md/environmental-systems.md` — wildlife environment read.
- Root `README.md` and `CHANGELOG.md`.

## What was verified vs. not verified

| Claim | Evidence class | Verified? |
|---|---|---|
| Deer profile values, caps, stream, seasonal formula | source-verified | yes |
| Threshold formula and public default enforcement | source-verified | yes |
| Damage factor opt-in and agronomy wiring | source-verified | yes |
| Damage reaches `cumulativeQuality` and harvest yield/test weight | source-verified | yes |
| Control cost, cap, duplicate, habituation, expiry, suppression | source-verified | yes |
| Observation freshness, cap, alerts, enabling tools | source-verified | yes |
| Hidden truth / exact factor leak | source-verified | yes (defect) |
| Grid pest-quality omission | source-verified | yes (defect) |
| Schema `enforcePayback` ignore and result `controlId` mismatch | source-verified | yes (defects) |
| Payback magnitude mismatch with live yield loss | source-derived arithmetic | yes (defect; pressure illustrative) |
| Fixed-seed dispatcher success / 365-day terminal run / second year | runtime-probed | **no** — not authorized |
| No source/test/catalog/lat changes | verified by not editing those trees | yes |

## Unverified runtime items

The following remain open for a future authorized runtime probe:
1. A fixed-seed `scout_wildlife` → `get_wildlife_status` → `install_wildlife_control` → harvest sequence through `invokeTool`.
2. A clean 365-day run terminal state with a deer host crop.
3. A second-season replay proving seeded pressure changes by year and controls persist past the year boundary.
4. Actual dispatcher idempotency/retry behavior for repeated install calls.

No runtime success is claimed for any of these.

---

## Implementation verification (2026-01-02)

Post-implementation checks actually executed in this workspace (after prior parallel-worker fixes plus this pass's changes):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/wildlife-deer.test.ts` | 7 pass / 0 fail (41 expect calls) |
| `bun test tests/unit/entity-readiness/wildlife-crow.test.ts tests/unit/engine/wildlife-scout-noop.test.ts` | 13 pass / 0 fail (70 expect calls) |
| `bun test tests/unit/engine/wildlife.test.ts` | 18 pass / 0 fail (91 expect calls) |
| `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` | 6 pass / 0 fail (23 expect calls) |
| `bunx biome check src/farmbench/engine/wildlife.ts src/farmbench/engine/spatial/grid-tick.ts src/farmbench/tools/registry.ts tests/unit/entity-readiness/wildlife-deer.test.ts` | exit 0 (3 pre-existing warnings, 1 info) |

New regression coverage lives in `tests/unit/entity-readiness/wildlife-deer.test.ts` (DEER-01..DEER-07). Files touched in this pass: `src/farmbench/engine/spatial/grid-tick.ts` (DEER-03), `src/farmbench/engine/wildlife.ts` (DEER-07), `src/farmbench/tools/registry.ts` (DEER-06 required args).

Runtime verification of the fixed paths is now exercised through the dispatcher by the new tests (scout → status → install sequences and grid tick), closing the previously "runtime-probed: no" items for these paths.
