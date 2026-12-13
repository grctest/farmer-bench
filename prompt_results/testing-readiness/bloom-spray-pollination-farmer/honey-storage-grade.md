# Path: honey storage grade

Scope: whether humid storage downgrades honey and whether the premium can
survive. Docs: `lat.md/enterprise-economics.md#Apiary quality`.

## Machinery

- `advanceHoneyStorage` (`src/farmbench/engine/apiary-quality.ts:310-336`)
  rolls the store's temperature and humidity forward as a bounded running
  average (365-day cap) from ambient weather each day; it is called from
  `src/farmbench/engine/bees-winter-storage.ts:108-116`.
- `dryStorageSuitability` (`:253-301`) prices loss from warm (>30 °C), humid
  (>65%), high-moisture (>18.6%) and long storage:
  `lossPct = min(60, lossPct * sqrt(days))` (`:281`), then maps to
  `gradeAfterDays` A/B/C/processing (`:287-294`).
- `apiaryStorageQuality` (`:339-392`) takes the worse of `gradeAfterDays` and
  the honey grade, returning the grade, loss, price multiplier
  (A 1 / B 0.9 / C 0.72 / processing 0.4, `:379-384`) and issues.
- At harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:253-280`)
  the lot grade is the worst harvested/stored grade and the value is scaled by
  the minimum grade multiplier. The winter storage pass stamps
  `honeyMoisturePct`, `honeyFloralPurityPct`, `storageTempC`,
  `storageHumidityPct`, `storageDays` and the derived stored grade
  (`bees-winter-storage.ts:117-149`).

So humid storage does downgrade the harvested lot's grade and value. PASS for
the downgrade direction.

## Finding F1 (high): the storage action can upgrade lots from caller input

`manageBeesStorage`
(`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:17-78`):

- moisture, purity, temperature, humidity and days all come from tool arguments
  with herd-entry defaults (`:23-39`),
- `stored = apiaryStorageQuality({...})` (`:49-56`),
- every `honey_extracted` lot is re-graded to `stored.grade` and its value is
  rescaled by `gradeMultiplier(stored.grade) / max(0.25, priorMultiplier)`
  (`:65-78`).

A caller who passes `moisturePct: 15, humidityPct: 30, days: 1` turns a
processing-grade lot (0.4) into grade A and multiplies its book value by 2.5.
The lot's own persisted quality is ignored, and the action never caps the new
grade at the lot's current grade. Since the lot grade feeds the grade-adjusted
market quote in `settledLotPriceCents`
(`src/farmbench/engine/market-sale-paths.ts:562-565`), the manufactured premium
can reach payable cash.

**Fix:** derive conditions only from persisted store state and the lot's own
quality, and clamp the re-grade so a storage action can never improve a lot's
grade or value (`min` with the prior grade/multiplier).

Runtime behaviour not re-probed.
