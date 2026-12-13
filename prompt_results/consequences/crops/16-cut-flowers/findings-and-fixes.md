# Findings and fixes — annual cut flowers

Run identity: seed 1, `standard`, `full`, 365 days (730 for year-boundary). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

Prior reports in this folder are historical. Re-checking each lead against current source:

| Prior lead | Status | Evidence |
|---|---|---|
| Flower lots must not carry grain moisture/test weight | Resolved | `harvestQualityOverlay` stamps null moisture/test weight and rejects a non-ornamental overlay (`src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`) |
| Caller grade/price must not regrade a held lot | Resolved | `holdFlowers` ignores `grade`, `priceCents`, temperature and humidity (`src/farmbench/tools/registry/storage.ts`) |
| Cull lots must not settle at florist outlets | Resolved | `settleFloristDemand` excludes cull (`QUALITY_REFUSED`); `direct-channels.ts#channelAcceptsGrade` |
| Warm hold must shorten vase life monotonically | Resolved | `advanceFlowerQuality` temperature/humidity penalties |

## Open findings (severity-ranked)

### CF-01 — A one-year flower stand is not expired at the year boundary, and its cut allowance renews (High)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`: the stand-expiry branch requires `stand.valuation?.kind === 'perennial'` and `standLifeYears`; immediately after, a `day === 365 && phase === 'night'` branch renews `flowerCutting` for `yearIndex + 1`. `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` resets `cutsThisYear` to 0 when the year advances.
- **Caller chain:** Night tick → `advanceFieldCrop` → stand renewal; next season `harvest_crop` → `flowerStandHarvestReady` sees 0 cuts and accepts again.
- **Persisted before/after:** before rollover `cutsThisYear = k < 4`; after rollover `cutsThisYear = 0`, stand still present, same `yieldPotentialPerAcre`, quality reset to 1 at each cut. `stand_life_years: 1` is not enforced.
- **Ledger/NAV effect:** four extra harvest lots and four extra cut-labour postings in year 2 from a stand that should have died.
- **Why it matters:** a 1-year crop can be farmed for multiple seasons, bypassing seed cost and the stand-life contract. Frost may kill it in cold winters (cut_flowers hardiness is +2 °C in `FROST_CROP_HARDINESS_C`), but that is weather-dependent, not a rule.
- **Exact fix:** expire any stand when `yearIndex - stand.plantingYear + 1 >= stand.valuation.standLifeYears` at day-365 night, not only `kind === 'perennial'`; keep the flower-cycle renewal only for stands that survive.
- **Positive regression:** plant in year 1, take 2 cuts, cross day 365 → stand cleared, no year-2 cut. **Negative regression:** a perennial block with standLifeYears > 1 still survives and renews.

### CF-02 — Cut labour, PPE and shift-cap preconditions are advisory at completion (High)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/labor.ts#postFlowerCutLabour` returns `{ state, reason }` when no employed worker, when `cut_gloves` PPE is missing, or when the daily shift cap is exceeded. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` sets `workerPosted = cutLabour.posting !== undefined` and, when not posted, still posts `cutLabourCents` (from `handHarvestLabourRequirementForCrop`) to `labor`/`cash` and completes the cut.
- **Caller chain:** `harvest_crop` → harvest order completion → `applyFlowerHarvestCompletion`.
- **Persisted before/after:** before no worker/PPE; after the cut lot exists and a labour ledger line was posted; no worker-hours or shift-cap update.
- **Ledger/NAV effect:** wages are charged as cash without worker accrual; the shift cap cannot stop a cut.
- **Exact fix:** if `postFlowerCutLabour` returns a reason, refuse completion (return the order to pending with the reason and `enablingTool: 'hire_worker'`/`'buy_ppe'`) instead of posting the fallback.
- **Positive regression:** no worker → `PRECONDITION_FAILED`, stand intact. **Negative regression:** employed worker with PPE → one posting, unchanged.

### CF-03 — Partial settlement force-culls the remainder; a zero-priced settlement still records and blocks retry (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`: for each touched lot the leftover `lot.quantity - taken` is returned with `grade: 'cull'` and `flowerQuality.grade: 'cull'`, and `culledBunches` is recorded. If every lot's pricing is refused, `settledBunchCount = 0` but an `ok: true` settlement row with the day key is still appended.
- **Persisted before/after:** florist_a leftover → cull; settlement key `${year}:${crop}:${day}` exists with 0 sold.
- **Ledger/NAV effect:** inventory value destroyed with no notice; same-day retry blocked by `ALREADY_SETTLED`.
- **Exact fix:** leave untouched remaining quantity saleable (only remove taken bunches), and only append a settlement row when `settledBunchCount > 0` (or return `QUALITY_REFUSED` without recording).
- **Positive regression:** sell 10 of 100 → 90 remain florist_a. **Negative regression:** cull-only lots → refusal with no settlement row.

### CF-04 — Frost hardiness diverges between the harvest gate and the stand-kill helper (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` publishes `cut_flowers: 2` and lists it in `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC` has no `cut_flowers` case and returns the default 0 °C.
- **Persisted before/after:** a frost between 0 and 2 °C is gated at harvest booking but not counted as kill pressure in the stand-kill path.
- **Exact fix:** derive `hardinessThresholdC` for ornamentals from `FROST_CROP_HARDINESS_C` (single table) and keep the provisional disclosure.
- **Positive regression:** −1 °C forecast → both paths agree it is damaging. **Negative regression:** +3 °C → no gate.

### CF-05 — Cut-window deadline is not observable before it closes (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight` emits expiry and settlement notices but no cut-window closing notice; `intercropAlerts`-style deadline alerts do not exist for flower cuts.
- **Exact fix:** add a scheduled deadline notice for each open cut window with the field id and `harvest_crop` enabling tool.
- **Positive regression:** three days before window end → notice. **Negative regression:** no open window → no notice.

## Non-findings (verified correct)

- Bunch unit is enforced; oilseed `sunflower` cannot enter flower paths (`isFlowerCropId` closed set).
- A cut outside the catalog window or beyond four cuts is refused at booking and re-checked at completion.
- `hold_flowers` refuses without a serviceable cooler (`COOLING_REQUIRED`) and above capacity (`COOLER_FULL`), and ignores caller grade/price/temperature.
- Night decay downgrades grade monotonically; cull cannot settle at the florist outlet.
- Demand cap is per crop/year and settlement is once per crop/year/day.
- Paid disposal is the single cull exit and posts a `losses` debit exactly once.
