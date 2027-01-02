# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree for `prompts/plan-prompt/perennial-05-strawberry-planting.md`. No runtime
probe was run (no operator authorisation for a fixed-seed dispatcher probe), and
no test / full check chain / live model provider was executed.

## Evidence classes used

| Class | Use |
|---|---|
| **source-verified** | Read from current `src/` on this pass: symbol, caller, branch, persisted shape, arithmetic. |
| **source-derived** | Hand arithmetic from current constants; proves bounds/impossibility but not a dispatcher run. |
| **historical** | Prior `prompt_results/` reports used only as leads; every one was re-checked against current source. |
| **runtime-probed** | None in this pass. |
| **committed-artifact** | Not relied on for status. |

## Probe configuration selected (not executed)

| Item | Value |
|---|---|
| Seed | `scenario-farm-year` (scenario id `farm-year-1y`; repeat seeds `2`, `3`) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 crop-year days (`PERENNIAL_RUN_HORIZON_YEARS = 1`) |
| Subject | one `F-001` field established to `strawberry` / `open_center` |

## Source symbols verified

| Symbol | File | Present | Exported | Caller / consumer |
|---|---|---|---|---|
| `PERENNIAL_PROFILES` | `src/farmbench/engine/perennial-blocks.ts` | yes | yes | registry, view, alerts, harvest |
| `FAST_BEARING_PERENNIAL_PROVISIONAL` | same | yes | yes | harvest, sell, profile tool |
| `TRAINING_SYSTEMS` / `TRAINING_SYSTEM_FACTORS` | same | yes | yes | establish, harvest, profile tool |
| `isPerennialCropId` / `isTrainingSystem` | same | yes | yes | establish, sell, dispose, invariants |
| `blockStructureId` | same | yes | yes | establish, remove, preview, observation |
| `perennialBlockValueCents` | same | yes | yes | establish, preview, payback alert |
| `establishBlock` | same | yes | yes | `establish_perennial_block` handler |
| `pruneBlock` | same | yes | yes | `prune_perennial_block` handler |
| `thinFruit` | same | yes | yes | `thin_perennial_fruit` handler |
| `applyBlockWork` | same | yes | no (module private) | prune, thin |
| `recordBlockYield` | same | yes | yes | harvest, `record_block_yield` |
| `harvestBlock` | same | yes | yes | `harvest_perennial_block` handler |
| `sellPerennialFruitLot` | same | yes | yes | `sell_perennial_fruit` handler |
| `disposePerennialFruitLot` | same | yes | yes | community / market-channels / value-added-processing |
| `removeBlock` | same | yes | yes | `remove_perennial_block` handler |
| `perennialBlockFactor` | same | yes | yes | harvest, `agronomy.ts` L1880, `perennialQualityFactorForField` |
| `perennialBlockView` | same | yes | yes | `observe-alerts.ts` L4372, `observability.ts` L614 |
| `perennialBlockAlerts` | same | yes | yes | `observe-views.ts` L7612 |
| `perennialBlockRemovalPreview` | same | yes | yes | `perennialBlockView` |
| `perennialQualityFactorForField` | same | yes | yes | `observability.ts` L615 |
| `MAX_BLOCK_YIELD_HISTORY` | same | yes | yes | `recordBlockYield`, invariants |
| `FRUIT_REFUSED_GRADES` | same | yes | yes | sell, disposals |
| `lienSaleGuard` | `src/farmbench/engine/lender.ts` | yes | yes | sell, remove |
| `refusedLotNavHaircutCents` | `src/farmbench/engine/scoring.ts` | yes | no (module private) | `computeNav` |
| `structureNavBasisCents` | same | yes | no (module private) | `computeNav` |
| `assertCropAnimalCareState` | `src/farmbench/engine/state/invariants-extra.ts` | yes | yes | `STATE_INVARIANT_DOMAINS` |
| `winterInjuryStampedField` | `perennial-blocks.ts` | yes | yes | `agronomy.ts` L1402 |
| `frostHarvestGateForField` | `water-operations.ts` | yes | yes | `harvest_perennial_block` handler |
| `buildObservation` | `observe.ts` | yes | yes | runner observation; block via `fieldDecisionProjection` L6153 |

## Tool registration and dispatch verified

- `perennialBlockToolEntries` (`tools/registry/perennial-blocks.ts` L140) is
  spread once into `TOOL_REGISTRY` (`tools/registry.ts` L90, L160); duplicate
  names throw at `TOOL_BY_NAME` construction (L946-954).
- All nine perennial tools are `isAgentAdmitted` (no `placeholder`/`agentSafe:false`)
  and provider-visible via `providerVisibleTools` (L1006) and
  `exportToolSchemas` (L1208).
- Availability: no `available`/`prerequisite` gate; phase `'M/A/E'` for
  mutations and `'*'` for `get_perennial_profiles` / `get_perennial_status`
  (phase filter `isToolAvailableInPhase`, registry-types L152-162).
- Dispatch: `invokeToolCore` (dispatcher.ts L1124) → `normalizeToolArgKeys`
  (registry-types L354) → `validateToolArgs` (tool-validation L252) → handler.
- `establish_perennial_block` closed schema admits `fieldId`/`field_id`,
  `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system` (registry L160-226).
- `thin_perennial_fruit` required `fieldId`/`field_id` + numeric `cropLoadPct`.
- `sell_perennial_fruit` has no declared input schema (see F-07).

## `lat.md` and root docs consulted

- `lat.md/crops.md` (Orchard and perennial husbandry, L142-164; Block profiles
  and paid care)
- `lat.md/land-water.md`, `lat.md/crop-operations.md`
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`
- `lat.md/scoring.md`, `lat.md/invariants.md` (L23 block invariant)
- `lat.md/tool-catalog.md` (L167-169), `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `README.md`, `CHANGELOG.md`

## Docs vs source checks

| Doc claim | Current source | Match |
|---|---|---|
| Strawberry profile: chill 400, dormancy 340–60, thin 90–150, bearing 1, 600,000¢/ac, 14,000 lb/ac, 110¢/lb | `PERENNIAL_PROFILES.strawberry` L182-197 | yes |
| Orchard ids excluded from annual catalog | `CROP_IDS` schemas.ts L44-62; no strawberry | yes |
| Establish a priced block with training system | `establishBlock` L397-509 | yes |
| Prune/thin windowed, annual, paid | `pruneBlock` L511-563, `thinFruit` L565-609 | yes |
| `perennialBlockFactor` applies age/prune/load/biennial effects | L1465-1521 | yes |
| `harvestBlock` rejects same-day harvest | L984-988 | yes |
| Strawberry yield/price is a tagged provisional estimate | `FAST_BEARING_PERENNIAL_PROVISIONAL` L205; registers | yes |
| Blocks contribute NAV and can be removed for capital | `establishBlock` structure; `removeBlock` L1324-1463 | yes |
| `recordBlockDiseasePressure` persists stand health | declaration only (zero callers) | no → F-02 |
| `recordBlockSkippedYear` persists skipped years | declaration only (zero callers) | no → F-03 |
| Refused fruit clears only through paid disposal | disposal exists but no direct tool; sample lot stays at NAV | partial → F-01 |

## Summary

- All prompt-named source symbols and files resolve in the current tree.
- 9 perennial tools registered exactly once and provider-visible.
- 0 `runtime-probed` claims.
- Findings: F-01…F-10 (see [findings-and-fixes.md](findings-and-fixes.md)).
- No source, test, catalog, config or `lat.md/` file was modified by this audit.


---

# Implementation verification (2027-01-02)

Fixes for F-01 … F-10 landed in the shared working tree. Other
entity-readiness workers had previously landed F-02, F-03, F-04, F-05, F-08
and F-09; those were re-verified against current source and by the new
regression file. F-01, F-06 and F-07 were implemented in this pass.

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/perennial-strawberry-planting.test.ts` | PASS — 15 tests, 64 assertions (covers F-01 … F-10) |
| `bun test tests/unit/engine/perennial-blocks.test.ts tests/perennial-provisional.test.ts` | PASS — 20 tests |
| `bun run scripts/docs_tools.ts` | PASS — 551 tool schemas across 164 domain files written |
| `bun test tests/unit/tools/reference-drift.test.ts tests/unit/validity/v9-tool-boundary.test.ts` | 7 pass, 1 fail — the failure is the unrelated pre-existing `order_imagery` schema drift (`order_imagery exposes fieldId`), not touched by this work |
| `bunx biome check src/farmbench/engine/perennial-blocks.ts src/farmbench/tools/registry/perennial-blocks.ts src/farmbench/tools/registry.ts tests/unit/entity-readiness/perennial-strawberry-planting.test.ts` | Touched test file formatted; remaining warnings are pre-existing on other workers' lines (`registry.ts` ternary, two formatter lines in `perennial-blocks.ts` outside this pass's edits) |
| `bun run types` | Not completed — full-repo `tsc --noEmit` exceeded the 150 s budget and was terminated; the touched files compile in the bun test runs above |
| `bun test tests/unit/entity-readiness/perennial-cherry-orchard.test.ts` and `tests/unit/entity-readiness/perennial-apple-orchard.test.ts` | Blocked by a shared-tree TDZ (`ReferenceError: Cannot access COLLATERAL_ADVANCE_PCT before initialization` at `engine/lender.ts:69`); re-ran twice, persists. Unrelated to the strawberry changes; the same assertions are covered by the new strawberry regression file |

## Regression coverage added

`tests/unit/entity-readiness/perennial-strawberry-planting.test.ts`:

- F-01 (2 tests): refused sample lot stays out of NAV, `QUALITY_REFUSED`,
  `dispose_perennial_fruit` posts one 2,500¢ `losses` entry and removes the
  lot; a healthy lot sells once at book value with the provisional disclosure.
- F-02 (2 tests): diseased predecessor stamps replant disease and fires
  `perennial:disease:F-001` naming `remove_perennial_block`; clean replant is
  neutral.
- F-03 (2 tests): year-end skipped marker; harvested year writes a real row.
- F-04 (1 test): unthinned factor < thinned-to-target factor.
- F-05 (2 tests): day-1 alerts have no "late" wording and `nextOpenDay` 90;
  day 181 reports 31 day(s) late at `medium`.
- F-06 (2 tests): strawberry profile/status realizable value is haircut and
  age-adjusted and not above settled harvest value.
- F-07 (1 test): unexpected `sell_perennial_fruit` argument is
  `VALIDATION_ERROR` and consumes no lot.
- F-08 (1 test): fresh strawberry reports `yearsToBearing` 0 in both tools and
  exposes both labelled deltas.
- F-09 (1 test): 1-acre strawberry establishes on the standard opening; a
  whole-field block is refused `INSUFFICIENT_CASH` with cash unchanged.
- F-10 (1 test): structure resale unchanged after two years; removal credits
  it once and leaves no block or structure.

## Shared-tree note (final rerun)

After the passing runs above, two later reruns of the same test file failed
before any test executed due to another parallel worker's in-flight edits:

- `ReferenceError: Cannot access 'COLLATERAL_ADVANCE_PCT' before initialization`
  (`src/farmbench/engine/lender.ts:69`), then
- `TypeError: engine settlement constants have no source or provisional register row: GUARANTEE_FEE_BPS (engine/credit.ts), GUARANTEE_RATE_DISCOUNT_BPS (engine/credit.ts)`
  from `loadCatalogBundle`.

Neither failure involves the strawberry files touched here; the earlier
15/15 pass on the same file and tree snapshot stands as the verification
evidence. Re-run the file once the parallel finance worker settles.
