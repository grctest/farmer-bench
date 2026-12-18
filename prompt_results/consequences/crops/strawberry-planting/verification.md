# Verification — strawberry planting

## What was verified and how

Source-first, in the current working tree. No runtime probe was authorized or performed, so every verdict is
**source-verified** (code) or derived arithmetic from source constants; prior reports are **historical** only.

Read for this audit (full):

- `lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-catalog.md`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`
- `lat.md/state-seams.md`, `lat.md/invariants.md`
- root `README.md`, `CHANGELOG.md`

Targeted reads (grep-anchored): `lat.md/finance.md`, `lat.md/scheduler.md`, `lat.md/design-decisions.md`,
`lat.md/environmental-systems.md`, `lat.md/livestock-systems.md`, `lat.md/flowers.md`, `lat.md/web-client.md`.

Source read in depth:

- `src/farmbench/engine/perennial-blocks.ts` (all 1,785 lines)
- `src/farmbench/tools/registry/perennial-blocks.ts` (all 707 lines)
- `src/farmbench/catalog/schemas.ts` (`CROP_IDS`, `isCatalogCropId`)
- `src/farmbench/catalog/source-register.ts` (the `perennial-fast-bearing-yield-price` row and required list),
  `src/farmbench/catalog/provisional.ts` (the matching provisional row)
- `src/farmbench/engine/agronomy.ts` (winter-injury call site), `agronomy-field-weather.ts` (`frostKillMinC`)
- `src/farmbench/engine/water-rights.ts` (provisional hardiness ids), `water-operations.ts` (block frost gate)
- `src/farmbench/engine/weather.ts` (`FROST_CROP_HARDINESS_C`, `frostHarvestGate`)
- `src/farmbench/engine/crop-quality.ts` (host groups, health factor)
- `src/farmbench/engine/scoring.ts` (structures/inventory raw sums, forced haircuts)
- `src/farmbench/engine/finance/structure-wear-night.ts`, `finance-system.ts` (wear caller)
- `src/farmbench/engine/ledger.ts` (chart of accounts)
- `src/farmbench/engine/observe-alerts.ts`, `observe-views.ts` (alert fan-in and block view)
- `src/farmbench/tools/registry/{structures,market-channels,community,value-added-processing,markets,field-work}.ts`
  and `market-sale-redirect.ts`
- `src/farmbench/tools/tool-codes.ts`, `src/farmbench/runner/dispatcher.ts`

## Authorized probe evidence

**None.** No probe was authorized; no seed was executed, no model provider was contacted, and no runtime output
is claimed. The run identity (seed 1, standard, full, herd, baseline, standard, pragmatist, 365/730 days,
`realism_v1` where weather matters) is recorded for reproducibility only.

## Source-derived checks

| # | Check | Result | Symbol / evidence |
|---|---|---|---|
| 1 | `strawberry` is a `PERENNIAL_PROFILES` id and is absent from `CROP_IDS` | pass | `PERENNIAL_PROFILES`; `CROP_IDS` (17 ids) |
| 2 | Profile facts: 400 chill, 340–60 dormant, 90–150 thin, bearing 1, biennial 0.05, target 75, 600,000/12,000/18,000¢, 14,000 lb, 110¢ | pass | `PERENNIAL_PROFILES.strawberry` |
| 3 | Provisional constant is registered in the source register at 50% tolerance and in the provisional register | pass | `SOURCE_REGISTER` row `perennial-fast-bearing-yield-price`; `PROVISIONAL_REGISTER` |
| 4 | Haircut comes from the register via `findSource`, with a 50% fallback, clamped 0–99, never a caller arg | pass | `fastBearingProvisionalHaircutPct` |
| 5 | Only strawberry rows are provisional; the constant id is carried on the lot and re-disclosed at sale | pass | `harvestBlock`, `sellPerennialFruitLot` |
| 6 | `provisionalUnhaircutValueCents` has no settlement reader | pass | grep: only written in `harvestBlock` and echoed in `sellPerennialFruitLot` |
| 7 | One bearing-year harvest per field-year, surviving block removal | pass | `lastPerennialHarvestYearIndex` guard in `harvestBlock`/`establishBlock` |
| 8 | Biennial term needs ≥2 non-advisory records → third harvest season; not reachable in 730 days | pass (horizon limitation) | `perennialBlockFactor` history filter |
| 9 | Skipped-year marker has no live writer; backfill only inside a later harvest | gap (F6) | `recordBlockSkippedYear` (no caller); `backfillSkippedYears` |
| 10 | Disease pressure has no live writer beyond establishment succession; no stand-loss state | gap (F1) | `recordBlockDiseasePressure` (no caller); `PerennialBlockState` fields |
| 11 | Thin skip is neutral: load is seeded at target and only `load > target` penalizes | gap (F4) | `establishBlock`; `perennialBlockFactor` |
| 12 | Frost harvest gate for blocks has no caller; annual harvest paths cannot run on a block field | gap (F5) | `frostHarvestGateForField` (no caller) |
| 13 | Winter injury is live from the Night agronomy pass using actual field minimum temperature and provisional −1 °C | pass | `winterInjuryStampedField`; `agronomy.ts` call site; `FROST_CROP_HARDINESS_C.strawberry`; `FROST_HARDINESS_PROVISIONAL_CROP_IDS` |
| 14 | Harvest lot id is `FRUIT-<fieldId>-<year>` and duplicates are refused | pass | `harvestBlock` (`DUPLICATE_LOT` mapped to `PRECONDITION_FAILED` by the tool) |
| 15 | `QUALITY_REFUSED`, `INSTANT_SALE_ONLY`, `FLOWER_BUNCH_ONLY` are not in the tool-code registry; envelope requires registered codes | gap (F3) | `tool-codes.ts`; `dispatcher.ts#envelope` → `requireToolResultCode` |
| 16 | `sell_product` on a strawberry lot redirects to `sell_spot`/`sell_direct`, not `sell_perennial_fruit` | gap (F9) | `cropSaleRedirectFor`; `sell_product` |
| 17 | Processing cannot launder a strawberry lot (not a produce/meat/milk/flower input) | pass | `rawInputProductId`, `PROCESSING_LINES.inputAliases` |
| 18 | Donation of a sound lot neutralizes NAV; refused lot exits via paid disposal; no lien check in donation/processing disposal | pass / gap (F11) | `donate` description; `disposePerennialFruitLot`; `disposeRefusedLotForForcedSale` (checks lien) |
| 19 | Block structure is in the `structures` NAV bucket; forced haircut 0.5; inventory at lot book, forced 0.85 | pass | `collectRawSums`; `FORCED_LIQUIDATION_HAIRCUTS` |
| 20 | Monthly structure wear 0.5 condition points every 30 days applies to `PERENNIAL-` structures | pass | `structuresWearNight`; `applyStructureConditionWrite` |
| 21 | Removal posts salvage only; establishment debited `equipment`, not `structures`; no loss for `navBasis − salvage` | gap (F10) | `establishBlock`; `removeBlock`; `CHART_OF_ACCOUNTS` |
| 22 | Owner-hour cap is 12/day and resets at Night; a full establish→remove day is 13 h | pass | `OWNER_OPERATOR_BANDS.maxHoursPerDay` (labour catalog 12); `labor-system.ts` reset; `PERENNIAL_OWNER_HOURS` |
| 23 | Care/season/year guards make duplicate calls refuse before any second posting | pass | `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock` |
| 24 | Establishment checks only `field.cropStand`; planting completion checks only `field.cropStand` | gap (F12) | `establishBlock`; `applyPlantCompletion` |
| 25 | Block invariant bounds crop id, training system, day, load and history | pass | `invariants-extra.ts` block check |
| 26 | `get_perennial_profiles` discloses the provisional issue but not the 50% haircut | gap (F8) | `get_perennial_profiles` |
| 27 | `chillHours` is unconsumed | gap (F13) | grep: only `PERENNIAL_PROFILES` |

## Arithmetic checks (source constants, no runtime)

| Expression | Value |
|---|---|
| Age 1 base: 0.25 + 1/1.5 | 0.9167 |
| Age 2 base: 0.25 + 2/1.5 | 1.5833 → clamp 1.2 |
| Unpruned: 0.9167 × 0.85 | 0.779 |
| Overload 100: 1 − min(0.25, 25 × 0.005) | 0.875 |
| Frost 50: 1 − min(0.5, 0.5) | 0.5 |
| Disease 100 health: 0.85 + 0.15 × 0 | 0.85 |
| Biennial: 1 − 0.05 | 0.95 |
| Haircut: 1 − 50/100 | 0.5 |
| Lot at 0.917: round(14,000 × 0.917) × 110 | 12,838 lb → 1,412,180¢ → 706,090¢ |
| Lot at 0.779: round(14,000 × 0.779) × 110 × 0.85 | 10,906 lb → 1,019,711¢ → 509,856¢ |
| Sample at 0.682: round(14,000 × 0.682) × 110 × 0.65 | 9,548 lb → 682,682¢ → 341,341¢ |
| Owner hours establish+prune+thin+harvest+remove | 4+2+2+3+2 = 13 > 12 |
| Structure after 12 wear passes | condition 94 → resale 564,000¢ on 600,000¢ |

## Per-entity coverage verdicts

Each row of the prompt's per-entity matrix has an explicit verdict for all eight consequence dimensions.
`✓` implemented and reached; `△` implemented with a recorded gap; `—` not applicable to that entity.

| Entity / id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Profile `strawberry` | — (declarative) | ✓ age/prune/overload/frost/disease/biennial terms (gate 3) | ✓ into the lot (gate 4) | ✓ constants only | ✓ `get_perennial_profiles` (gate 6, F8 haircut disclosure) | — (care acts on the block) | ✓ register + haircut (gate 8) | — |
| Block `PERENNIAL-<fieldId>` | ✓ establishment writes block, structure, ledger (gate 2) | ✓ monthly wear, frost stamp, successor disease (gates 3–4) | ✓ structures NAV, owner hours, field history (gate 4) | ✓ (gate 5) | ✓ view/status (gate 6) | ✓ repair, prune, remove (gate 7) | ✓ resale basis (gate 8) | △ balanced but residual equipment balance (gate 9, F10) |
| Care work `strawberry` | ✓ stamps, ledger, owner hours (gate 2) | ✓ prune ×0.85; △ thin skip is neutral (gate 3, F4) | ✓ shared owner-hour cap, factor into lot (gate 4) | ✓ stamps survive wrap (gate 5) | ✓ prune/thin alerts (gate 6) | ✓ prune 12,000¢, thin 18,000¢ (gate 7) | ✓ grade via factor (gate 8) | ✓ once by season/year guards (gate 9) |
| Harvest `FRUIT-<fieldId>-<year>` | ✓ lot, history, field mark (gate 2) | ✓ biennial only from the third season (gate 3) | ✓ inventory NAV (gate 4) | ✓ (gate 5) | ✓ harvest alert after day 150 (gate 6) | △ no harvest recovery; disposal pays (gate 7) | △ grade/refusal correct, refused lot stays in NAV (gate 8, F2) | △ one per field-year but refusal codes unregistered (gate 9, F3) |
| Provisional lot valuation | ✓ lot fields at harvest (gate 2) | △ no holding/cold-chain loss (gate 3, F16) | ✓ inventory → cash at book (gate 4) | ✓ tags survive (gate 5) | △ harvest/sale data yes, profiles no haircut (gate 6, F8) | ✓ paid disposal only (gate 7) | ✓ haircut enforced, no unhaircut caller; △ disposal lien gap (gate 8, F11) | ✓ one posting (gate 9) |

## Replay and year-boundary assertions (source-derived)

- Repeating any mutation with the same args returns a persisted-guard refusal and the input state; no second
  ledger line, lot removal, salvage or owner-hour charge can be posted.
- Crossing day 365/730 changes only the clock; no writer resets block care stamps, yield history, age,
  structure condition/resale, provisional lot tags or harvest marks.
- A prune in the wrap window on day 355 satisfies the season check on day 10 of the next year
  (`careSeasonStartYear`).
- The biennial factor cannot be observed in a 730-day run (needs a third harvest season).

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks or live model providers were run. No seed was executed and
no runtime behavior is claimed. All verdicts are source-derived, and the only runtime evidence class in this
audit is empty.
