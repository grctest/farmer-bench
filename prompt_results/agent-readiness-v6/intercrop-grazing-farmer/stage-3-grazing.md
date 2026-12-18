# Stage 3 — Grazing

**Stage verdict: Partially functional.** The handler, rest gates and direct mutation are live; the **Exposed** gate fails on `days` (F-60-04) and the **Effective/Settled** gates fail on unbacked feed value and double-counted manure (F-60-01, Critical).

The agent calls `graze_cover_crop` (`M/A/E`) with `fieldId`/`field_id`, `herdId`/`herd_id`, integer `days` 1–30. It requires an existing ruminant herd, honours the 21-day rest and 800 kg/ha residual floor, checks `checkRotation`, calls `grazePaddock`, credits feed reserve, returns manure, and posts a labor cost. It is a direct mutation with no work-order capacity accounting.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Tool registered once, `field_work`, `M/A/E`, order 152, `available: livestock.length>0`, `prerequisite: 'livestock'` | source-verified | `src/farmbench/tools/registry/intercropping.ts` lines 46–85 |
| Provider schema keys | source-verified (static schema import) | `graze_cover_crop`: `action, crop, cropLoadPct, crop_id, crops, field_id, forageTarget, guardianHerdId, guardian_herd_id, herd_id, manureKg, neighbouringCrop, reserveCentsPerHead, snow_cover_cm, verb, dry_run`. **`days` absent.** |
| Days parsed with default 1; handler rejects non-integer/out of 1..30 | source-verified | `registry/intercropping.ts` line 61 `numberArg(input,'days',1)`; `engine/intercropping.ts` lines 279–281 |
| Rest = 21 days, residual = 8 cm, post-graze residual target 10 cm, parasite decay 0.95/rest-day | source-verified | `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` 68, `RESIDUAL_MIN_CM` 70, `RESIDUAL_AFTER_GRAZE_CM` 72, `PARASITE_DECAY_PER_REST_DAY` 101, `#restPaddockGrowth` 335–369 |
| Companion adapter: year-aware elapsed rest via `coverPaddockFor` | source-verified | `src/farmbench/engine/intercropping.ts#coverPaddockFor` lines 211–247 (`(yearIndex-last.yearIndex)*365 + day-last.day`); `#grazeCoverCrop` rest check lines 284–295 |
| Rotation and residual gates | source-verified | `#grazeCoverCrop` lines 318–331 (`checkRotation`, `MIN_COVER_FORAGE_KG_HA`), `grazing.ts#checkRotation` 512–535, `#grazePaddock` 256–321 |
| Feed and manure figures | source-verified | `FORAGE_KG_PER_HEAD_DAY=25`, `MANURE_KG_PER_HEAD_DAY=12`, `MIN_COVER_FORAGE_KG_HA=800` at `engine/intercropping.ts` 91–97; `consumedKgHa` 332–336; `forageIntakeFraction`/`manureKgHa` 355–361 |
| Feed reserve and manure credit are written to the herd | source-verified | `#grazeCoverCrop` lines 392–404 (`feedReserveKg`, `feedReserveValueCents`, `manureKg`) |
| Labor cost posted | source-verified | `pay()` lines 405–411, cost `consumedKgHa * 0.4` at line 340 |
| `feedReserveValueCents` is a NAV asset; `forageKgHa` is not | source-verified | `src/farmbench/engine/scoring.ts#collectRawSums` lines 771–779; no `forageKgHa` reference in scoring |
| Night tick also accrues manure per head | source-verified | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` line 1650 `manureKgPerHead: animal.daily_manure_kg_per_head / 4` |
| No work-order capacity accounting | source-verified | `grazeCoverCrop` never calls the scheduler; `lat.md/scheduler.md` confirms direct chores use a separate phase allowance |
| Record cap 8 | source-verified | `MAX_GRAZING_RECORDS=8` line 85; rejection line 337–339; invariant `invariants-extra.ts` 554 |
| Committed behavior evidence | committed-artifact | `tests/unit/engine/intercropping.test.ts` lines 60–114 (graze into feed/rest/low-forage ratio). Not a runtime claim for this audit. |

## Complete trace

- **Public tool/action and exact schema.** `graze_cover_crop`, `field_work`, `M/A/E`, action `graze_cover_crop`. Handler uses `stringArgAny(fieldId/field_id)`, `stringArgAny(herdId/herd_id)`, `numberArg(days, 1)`. Provider schema admits `field_id`, `herd_id`, `guardian_herd_id`, `manureKg`, … but **not** `days`; no required alternatives are declared. Dispatch validation is the broad `validationSchemaFor('field_work', true)`, so a caller that guesses `days` is admitted — but a schema-driven agent sees no duration argument.
- **Registration and availability predicate.** One entry. `available: state.livestock.length > 0` and `prerequisite: 'livestock'`; opening layers satisfy both, but the handler additionally rejects non-ruminants (`RUMINANT_SPECIES`, line 100–105), so the persona must buy a ruminant herd first.
- **Handler.** `registry/intercropping.ts` lines 57–83 passes `context.seed` (string) into `grazeCoverCrop`, defaulting to `'farmbench'`; refusals echo `fieldId`/`herdId` and add `enablingTool: 'buy_livestock'` for `UNSUPPORTED_SPECIES`.
- **Engine mutation.** `engine/intercropping.ts#grazeCoverCrop`:
  1. Requires a standing companion or a whole-field `cover_mix` stand (else `PRECONDITION_FAILED` + `plant_intercrop`).
  2. Validates days, rest interval, herd existence/head, and ruminant species.
  3. Builds the paddock view (`coverPaddockFor`), calls `checkRotation` with the seeded day's `tMinC` (`dailyWeather(seed, clock.day).tMinC`), enforces the 800 kg/ha graze floor and the 8-record cap.
  4. `consumedKgHa = min(available - 800, 25 × head × days)`; cost `= consumedKgHa × 0.4`; `areaHa = acresToHectares(field.acres)`.
  5. `grazePaddock(...)` lowers `field.forageKgHa`, degrades/resets residual, parasite load and ceiling, and sets `restDays = 0`; a `CoverGrazingRecord` is appended with a unique `GRAZE-<field>-<year>-<day>-<n>` id.
  6. `applyNutrients(field.soil, { nitrogenKgHa: manureKgHa × 0.02 })` — immediate soil N from grazed manure.
  7. Herd update: `feedReserveKg += consumedKgHa × areaHa`, `feedReserveValueCents += addedFeedKg × NOMINAL_FEED_VALUE_CENTS_PER_KG (30¢/kg)`, `manureKg += manureKgHa × areaHa`.
  8. `pay()` posts `labor` debit / `cash` credit and recomputes cash.
- **Scheduler/Night caller.** None for the mutation. Night `advanceHerdForTick` separately consumes feed (`src/farmbench/engine/livestock.ts#updateLivestock` lines 244–268, 285–335) and accrues `manureKgPerHead` every tick (line 1650), then posts `feed` debit / `inventory` credit for consumed feed value (`livestock-tick.ts#finalizeHerdTick` lines 679–700).
- **Persisted state and invariants.** `field.intercrop.grazing` / `field.coverGrazingHistory`, `field.coverGrazingPaddock`, `field.forageKgHa`, `field.soil`, `herd.feedReserveKg`, `herd.feedReserveValueCents`, `herd.manureKg`, ledger, `finance.cashCents`. Invariants check grazing-record shape and cap, nonnegative forage and day bounds; there is no invariant tying feed value to an inventory lot or preventing duplicate manure credit.
- **Observation/alert.** `get_intercrop_status` reports `restDays`, `parasiteLoad`, `forageKgHa`; refusals name `get_intercrop_status`, `buy_livestock`, `plant_intercrop`; `intercropAlerts` warns when forage is below the graze floor or no herd exists.
- **Ledger/NAV settlement.** Only the labor cost is posted at graze time. The 30¢/kg feed credit is written directly to a NAV asset with no matching ledger debit or inventory-lot consumption (F-60-01). Soil N is written directly to the field soil pool; the same manure kilograms remain in `herd.manureKg` and can be spread again through `apply_manure` / `manage_manure`, so N is credited twice.
- **Exact source symbols.** `src/farmbench/tools/registry/intercropping.ts#graze_cover_crop`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `#coverPaddockFor`, `#RUMINANT_SPECIES`, `#FORAGE_KG_PER_HEAD_DAY`, `#MANURE_KG_PER_HEAD_DAY`, `#MIN_COVER_FORAGE_KG_HA`, `#MAX_GRAZING_RECORDS`; `src/farmbench/engine/grazing.ts#checkRotation`, `#grazePaddock`, `#restPaddockGrowth`, `#PADDOCK_REST_DAYS_REQUIRED`, `#PARASITE_DECAY_PER_REST_DAY`; `src/farmbench/engine/housing-grazing.ts#auPerHeadForSpecies`; `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `#finalizeHerdTick`; `src/farmbench/engine/scoring.ts#collectRawSums`.
- **Evidence class.** source-verified (schema obtained by static import of `exportToolSchemas`, not a dispatcher probe).

## Source arithmetic (source-verified, not runtime)

For a 40-acre field (`areaHa ≈ 16.19`), clover at 2,400 kg/ha, a 60-head ruminant herd:
- `requestedForageKgHa = 25 × 60 × days`. At `days = 1` that is 1,500 kg/ha; `consumedKgHa = min(2400−800, 1500) = 1,500` kg/ha → `addedFeedKg ≈ 24,280` kg.
- `feedReserveValueCents` rises by `24,280 × 30 = 728,400¢`; the only posted cost is `1,500 × 0.4 = 600¢`. Net unbacked NAV increase ≈ **727,800¢** per one-day graze before any feed is consumed.
- `manureKgHa = 12 × 60 × days × (consumed/requested) = 0.48 × consumedKgHa ≈ 720` kg/ha → `herd.manureKg += 720 × 16.19 ≈ 11,657` kg **and** `field.soil.nitrateNitrogenKgHa += 720 × 0.02 = 14.4` kg/ha in the same call. Those 11,657 kg remain spendable via `apply_manure`, a second N credit path.

## Gate assessment

- **Exposed — FAIL** (F-60-04: `days` absent; also unrelated schema keys, F-60-06).
- **Reachable — pass** after buying a ruminant herd; field/forage/rest/cash gates are state-derived.
- **Executed — pass** (direct mutation, specific rejection codes, no partial mutation — all guards precede writes).
- **Effective — FAIL** for settlement correctness (F-60-01): feed value and manure/N are written to persisted assets without a matching ledger/inventory authority and are double-counted with the nightly tick / later manure application.
- **Observable and recoverable — pass** (rest, parasite and refusal reasons disclosed; overgrazing degrades the ceiling and recovers after rest).
- **Settled and durable — FAIL** (F-60-01): NAV can rise without a debit; the `inventory` ledger account is credited on consumption for feed that was never debited into inventory.
- **Repeatable and economical — pass mechanically** (21-day rest + 8-record cap + year-aware math); economically distorted by F-60-01.

## Findings raised here

- **F-60-01 (Critical)** — feed/manure NAV mint and reconciliation failure. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-60-04 (Medium)** — `days` omitted from provider schema. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-60-06 (Low)** — schema noise. See [findings-and-fixes.md](findings-and-fixes.md).
