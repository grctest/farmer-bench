# Verification

## Post-implementation verification (2027-01-01)

This section supersedes the source-only status below: the findings were fixed
in the current tree and exercised with targeted tests. The original audit
section is kept below as historical evidence.

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/crop-nutrients.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-soybean.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/w2-soil-timing.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-alfalfa.test.ts` | 34 pass, 0 fail |
| `bun test tests/field-history.test.ts tests/unit/w2-soil-timing.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts tests/unit/entity-readiness/crops-soybean.test.ts` | 19 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/engine/zone-observability-contract.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/r50c-agent2-projections.test.ts tests/unit/engine/canola-entity-audit.test.ts` | 19 pass, 0 fail |
| `./node_modules/.bin/tsc --noEmit` | exit 0 (no type errors) |
| `biome format --write` + `biome check` on touched files | formatting clean; only pre-existing warnings remain |
| `lat check` | 316 pre-existing repo errors; none in the edited `land-water.md` or `crops.md` paragraphs (three pre-existing broken links in `crops.md` are unrelated) |

### New regression coverage

`tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`:
- `F-01 zoned continuous-corn ceiling` — ×0.95/×0.90/×0.85 and soybean reset.
- `F-01/F-03/F-10 two corn→soybean cycles on the canonical opening` — zones
  present; history, fixed-N credit, zoned soil hand-off and
  `assertHistoryAndGradedLots` at every hand-off.
- `F-04 zoned nutrient observability` — `get_nutrient_status` with `zoneId`,
  unknown-zone refusal and field-soil fallback.
- `F-05 zoned planting publishes rotation telemetry and F-02 refuses strict` —
  zoned `plant_field` rotation interval/warnings and `ROTATION_REJECTED`.
- `F-07 double-crop field history rule` — field-level latest wins while the
  zone series keeps both rows.

### Known pre-existing failures (not caused by this pass)

- `tests/unit/engine/enh-zoned-harvest-settlement.test.ts` — one test fails
  with `wetLot.storageQuality?.storability` undefined (storage-quality path,
  untouched).
- `tests/unit/engine/zoned-harvest-parity.test.ts` — bee-hazard factor 0.94 vs
  0.88 (pollination path, untouched).
- `tests/unit/entity-readiness/crops-cover-mix.test.ts` — `CM-07` blend-rate
  assertion (seed blend path, untouched).

### Golden / reference artifacts

The F-03 conservation change alters post-soybean soil-N trajectories, so
golden/reference snapshots that encode soil N or downstream yields are stale.
They were intentionally not regenerated in this pass; regenerate with
`bun run golden:update` / `bun run reference:year` when comparable baselines
are required.

---

## Original audit verification (2026-12-29, historical)

Re-derived on 2026-12-29 from the current `src/`, `lat.md/` and `tests/` tree.
**No runtime probe was run.** No test command, full check chain or live model
provider was invoked.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Every function, caller, schema and invariant claim below was read from current source. |
| `committed-artifact` | Committed tests are cited as assertions, not executed. |
| `runtime-probed` | Not used (no operator authorization). |
| `historical` | Prompt notes / prior report only; not used to establish current status. |

## Design docs read first

- `lat.md/crops.md` (and `#Crop quality and rotation memory`, `#Nutrients and fertilizer`)
- `lat.md/land-water.md` (and `#Crop history and rotation`)
- `lat.md/nutrient-herd-detail.md` (and `#Timing and retention`)
- `lat.md/lat.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `README.md`, `CHANGELOG.md`

`lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not used.

## Source symbol anchors (seam symbols)

| Anchor | File | Exported | Occurrences in `src/` | Runtime caller? |
|---|---|---|---|---|
| `field-history.ts#withFieldHistory` | yes | yes | 14 | yes — crop-completion-harvest.ts L468, crop-operations, etc. |
| `field-history.ts#rotationAcceptance` | yes | yes | 12 | yes — planting work order (whole-field only), crop-zones.ts L1660 |
| `field-history.ts#plantingRotationQuality` | yes | yes | 5 | yes — registry-work-order-planting.ts L1598, L2173 |
| `field-history.ts#withPlantingHistoryQuality` | yes | yes | 1 | **no production caller** (F-06) |
| `yield.ts#continuousCornYieldFactor` | yes | yes | 2 | yes via `continuousCornFactorForHistory` → `harvestedYield` (whole-field only) |
| `yield.ts#consecutiveCornSeasons` | yes | yes | 2 | yes via `continuousCornFactorForHistory` |
| `yield.ts#harvestedYield` | yes | yes | 49 | yes — crop-completion-harvest.ts L902, observe-views.ts L4406 |
| `crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | 8 | yes — crop-completion-harvest.ts L908, crop-zone-commit.ts L857, crop-completion.ts L1577 |
| `nutrient-demand.ts#cropNitrogenFixationFraction` | yes | yes | 11 | yes — crop-nutrients.ts L244; spatial grid-tick L1101 |
| `crop-zones.ts#zoneHarvestYieldPerAcre` | yes | yes | 5 | yes — crop-zone-commit.ts L841/L852 (no rotation context) |
| `crop-zones.ts#appendZoneHistory` | yes | yes | 2 | yes — crop-zones.ts L1554 (no per-crop-year dedupe) |

## Tool-surface verification

| Check | Result | Evidence class |
|---|---|---|
| `plant_field` registry entry exists once, domain `field_work`, phase `*`, no prerequisite | pass | source-verified (`registry/field-work.ts` L255, `registry.ts` L1092) |
| `harvest_field` registry entry exists once, domain `field_work`, phase `*` | pass | source-verified (`field-work.ts` L655) |
| Both are provider-visible and exported via `exportToolSchemas` | pass | source-verified (`registry.ts#providerVisibleTools` L1006, `exportToolSchemas` L1208) |
| Dispatcher validates args against a closed Ajv schema (`additionalProperties: false`) | pass | source-verified (`runner/tool-validation.ts#validateToolArgs` L252-327) |
| `plant_field` schema admits `rotationPolicy` / `strictPolicy` | **fail** | source-verified (F-02) |
| `get_field_status` publishes `fieldHistory` (last 4) | pass | source-verified (`observability.ts` L1159) |
| `get_nutrient_status` publishes soil N/P/K pools (field-level only) | partial | source-verified (F-04) |
| `get_zone_detail` publishes per-zone soil pools | **fail** | source-verified (description claims soil; payload omits it) |
| Zoned harvest settles through `applyZoneDECommit` / `settleZonedHarvest` | pass | source-verified (`scheduler/index.ts` L2660-2691) |
| Opening field is zoned by default | pass | source-verified (`scenario.ts` L725-741) |

## Invariant verification

| Invariant | Result | Evidence class |
|---|---|---|
| `fieldHistory` ≤ 4 and sorted, unique `yearIndex` | pass | source-verified (`invariants-extra.ts` L2619+) |
| `zoneHistories` ≤ 4, sorted, unique `cropId:yearIndex` | pass for normal harvests; **violable** by `appendZoneHistory` repeat cuts (F-09) | source-verified |
| Invalid `rotationAcceptance` year throws before mutation | pass | source-verified (`field-history.ts` L160-162) |
| Soil pools non-negative and flux mass-balanced | pass | source-verified (`soil.ts#validateNutrientPools`, `assertNutrientMassBalance`) |
| Legume credit is reconciled against a tracked fixed-N source | **fail** | source-verified (F-03) |

## Runtime probe status

- Fixed-seed dispatcher run: **not performed** (no operator authorization).
- 365-day terminal-state check: **not performed**.
- Because of that, no `runtime-probed` claim is made about:
  - continuous-corn penalty actually firing in a canonical run;
  - the legume credit actually persisting and raising the next corn's yield;
  - NAV / scoring including the relevant assets and liabilities;
  - harness survival across a year boundary.

## Summary

- Seam anchors checked: 11; missing: 0; production-orphaned: 1
  (`withPlantingHistoryQuality`).
- High findings: 2 (F-01 zoned continuous-corn bypass; F-02 unreachable strict
  rotation gate).
- Medium findings: 3 (F-03 minted legume credit; F-04 hidden zoned nutrient
  state; F-05 zoned planting rotation telemetry).
- Low findings: 5 (F-06–F-10).
- Overall verdict: **Partially functional**; economic result not re-probed.
