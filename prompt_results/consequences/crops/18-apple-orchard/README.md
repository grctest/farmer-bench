# Consequence audit — apple orchard (`apple` perennial block)

Source-verified audit of what follows neglected, delayed, mistimed, unfinished or bypassed care of one
`apple` block. The `apple` id is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS`
entry: `src/farmbench/catalog/schemas.ts#CROP_IDS` lists 17 annual/flower ids and `apple` is absent;
`#isCatalogCropId` is a pure membership test and never widens the list. No annual apple crop id,
planting operation or catalog quote was invented.

Reports in `prompt_results/consequences/crops/apple-orchard/` and
`prompt_results/entity-readiness/perennial/apple-orchard/` are **historical leads only**. This audit
re-derived every verdict from current source and current `lat.md` docs; see the "Resolved since prior
audit" section in `findings-and-fixes.md`.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | canonical `standard` opening from `src/farmbench/engine/scenario.ts`: field `F-001`, 40 acres (`scenario.ts#buildOpeningField` line 710), `tenure: 'leased'` (line 581), cash `10,000,000¢` (line 82), operating line `5,000,000¢` (line 83) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days default; 730 days for multi-year/year-boundary claims; bearing claims derived from source arithmetic (`age = yearIndex − establishedYearIndex + 1 ≥ 4`) because a 365/730-day run cannot reach bearing |
| Realism variant | `realism_v1` where frost-pocket / Night weather seams matter; `blockWinterInjuryPctForCold` needs `clock.phase === 'night'` |
| Repeat seeds | `2` and `3` required by contract but **not executed**; no seed-variation claim is made |
| Runtime probing | **Not re-probed.** No fixed-seed dispatcher probe, no tests, lint, typecheck, `lat check`, full checks or live provider. No probe authorization was exercised; no `runtime-probed` claim appears in this folder. |
| Evidence classes | **source-verified** (current `src/farmbench/**` with live caller chain); **committed-artifact** (shipped JSON/reference docs); **historical** (prior reports only); **runtime-probed** (none) |

## Evidence contract observed

- Implementation map: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/crops.md`, `lat.md/scoring.md` plus root `README.md` and `CHANGELOG.md`. A repository-wide
  search over all non-test `lat.md/**/*.md` was used to locate every orchard/perennial claim; no
  status was taken from `plans/`, `deferred/` or old prompt prose.
- Source first: `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts`,
  `src/farmbench/catalog/schemas.ts`, `ledger.ts`, `scoring.ts`, `core/rng.ts`, `storage-logistics.ts`,
  `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `water-rights.ts`, `water-operations.ts`,
  `weather.ts`, `crop-quality.ts`, `finance-system.ts`, `finance/structure-wear-night.ts`,
  `machinery.ts`, `postharvest.ts`, `value-added-processing.ts`, `lender.ts`, `market-sale-paths.ts`,
  `registry.ts`, `registry-types.ts` were read before `prompt_results/`.
- A helper, constant, notice or schema without a live caller is not counted as an implemented
  consequence (`recordBlockSkippedYear`, `recordBlockDiseasePressure`, `frostHarvestGateForField`,
  `chillHours` are the four principal dead seams).

## Overall verdict — **Partially functional**

- **Technical support: Partially functional.** The priced lifecycle is real and public-tool driven:
  `establish_perennial_block` posts establishment capital and a `PERENNIAL-<fieldId>` structure at
  condition 100; `prune_perennial_block`/`thin_perennial_fruit` post paid care with season/year guards
  and a shared owner-hour cap; `harvest_perennial_block` enforces `NOT_BEARING` and mints one
  quality-graded `FRUIT-<fieldId>-<year>` lot; `sell_perennial_fruit` and `remove_perennial_block`
  settle once with refusal/lien guards; Night persists winter injury and structure wear. Gaps remain
  in affordability, winter-injury timing, dead seams (skip-year, disease, frost-harvest, chill),
  advisory history eviction, observation detail and schema quality; critically, a post-harvest line
  can relabel a refused/low-grade apple lot as grade `A` and the fruit outlet settles it.
- **Economic result: Not viable within the scored 365-day horizon; conditionally viable only at
  bearing over ≥4 years.** Apple bears at age 4, so 365 and 730 days cannot monetise it. On the
  opening 40-acre field establishment is `40 × 1,800,000 = 72,000,000¢` against `10,000,000¢` cash
  (the `5,000,000¢` operating line is never drawn) and no partial-acre argument exists. At bearing,
  one acre yields at most `20,000 lb × 45¢ = 900,000¢` gross against `1,800,000¢` establishment plus
  `24,000¢/ac` prune and `32,000¢/ac` thin each year; `get_perennial_profiles` publishes
  `noMonetizationPath: true`.

## Per-entity coverage matrix (explicit verdict per dimension)

Verdicts: **Pass**, **Partial** (mechanic exists but weak/missing consequence), **Gap** (no live
consequence), **N/A** (no such state). All eight required dimensions appear in each row.

| Entity / current id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Profile `apple` (`PERENNIAL_PROFILES.apple`, `isPerennialCropId`, `get_perennial_profiles`, absent from `CROP_IDS`) | Pass: all published profile fields verified | Partial: `chillHours: 900` has no consumer | Partial: only reaches the block/field | Pass: static source data | Pass: profiles tool discloses windows, costs, `noMonetizationPath` | N/A | N/A | N/A |
| Block `PERENNIAL-<fieldId>` (`establishBlock`, `perennialBlockValueCents`, `establish_perennial_block`, condition 100) | Pass: cash −cost, structure +cost, block written | Partial: structure condition −0.5 per 30-day Night wear | Pass: NAV structures bucket + owner hours | Pass: stamps, age, resale survive rollover | Pass: status/view disclose age, salvage, years-to-bearing | Pass: paid removal at worn resale basis | Partial: forced-liquidation structures haircut 0.5 | Pass: one balanced posting, lien guarded, once |
| Care work `apple` (`pruneBlock`, `thinFruit`, `applyBlockWork`, `PERENNIAL_OWNER_HOURS`) | Pass: stamped prune/thin, `labor`/`cash` ledger | Partial: ×0.85 missed-prune penalty persists; skipping thin costs nothing | Pass: 2 h from a 12 h shared cap | Pass: season and year guards persist | Pass: `perennial:prune:`, `perennial:thin:` alerts with window + enabling tool | Pass: prune clears frost injury; thin resets load | N/A | Pass: duplicate rejected, one posting |
| Harvest `apple` (`harvestBlock`, `perennialBlockFactor`, `recordBlockYield`) | Pass: lot minted, history written, field harvest guard | Partial: biennial term lags; skip marker only at a later harvest | Partial: lot + history; disease never spreads | Pass: history ≤4, `lastPerennialHarvestYearIndex` persists | Partial: harvest alert only after day 160 | Pass: a later bearing year can harvest | Partial: 0.85/0.7 grade thresholds; `sample` refused at sale | Pass: `ALREADY_HARVESTED`, `DUPLICATE_LOT` guards |
| Fruit lot `FRUIT-<fieldId>-<year>` (`sellPerennialFruitLot`, `lienSaleGuard`, `removeBlock`) | Pass: cash posted, lot consumed | Gap: no cold-chain/holding discount | Partial: lien can pledge it; disposal routes now shared | Pass: lot persists until sold/disposed | Partial: no lot badge in block view; refusal only at sale | Pass: paid disposal 2,500¢ via donate/process/forced sale | **Critical gap: post-harvest line launders refused/low grade to `A`; refused lots still count at book in NAV; disposal has no lien guard** | Pass: sale/disposal post once; second sale `NO_SUCH_LOT` |

## Coverage caveats

- No runtime path was executed. All verdicts are **source-verified** or **committed-artifact**.
- A 365-day and a 730-day run cannot reach bearing; bearing is derived from
  `age = clock.yearIndex − establishedYearIndex + 1 ≥ profile.bearingAgeYears`.
- The `sell_perennial_fruit` provider schema is a **committed-artifact** read from
  `docs/reference/tools/field-work-19.json#sell_perennial_fruit`; it advertises `lot_id` and no
  `required` key, while dispatcher alias expansion maps `lotId` → `lot_id`.
- UI-only surfaces (`src/_astro/**`) are out of scope except where a tool result feeds them.
- Severity: **Critical** = live mint of money / corrupt persisted state; **High** = required
  consequence bypassable or missing on a live public path; **Medium** = consequence exists but
  miscalibrated or partially observable; **Low** = disclosure/schema quality.

Severity counts (details in `findings-and-fixes.md`): **Critical 1 · High 3 · Medium 9 · Low 2.**
