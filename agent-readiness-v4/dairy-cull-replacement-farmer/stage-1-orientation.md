# Stage 1 — Orientation (v4)

**Intended behavior (lat.md).** An agent should see herd age, production, cull candidates and empty stalls before committing turnover (`lat.md/livestock-systems.md`, `lat.md/livestock.md#Herds`).

**Works now.** `get_herd_status` is richer than in v3: beyond head/health it returns `conditionScore`, `reserves.feedDaysRemaining`/`waterDaysRemaining`, `withdrawal`, `care.reasons`, and a `housing` projection with `mode`, `occupancyHead`, `capacityHead`, `welfareHousingPoints` and `bunkCode` (`src/farmbench/tools/registry/foundation.ts#herdStatus:173-230`; confirmed in a seed-1 probe). `buy_livestock` now supports an adult age via `ageDays`/`adult` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1085-1095`), and exported schemas advertise `herdId`, `species`, `head`, `inventoryLotId`.

**Broken / missing.** There is still no `cullValueCents`, `replacementTargetHead` or arrival-standstill countdown in either herd status or `buildObservation` (DCR-04/06/10). The housing fields appear only on herds that have them; there is no dedicated `get_housing_status` or free-stall count (DCR-05). `foundation.ts:257` uses `standstillStatus` (reportable disease), not `arrivalStandstill`.

**Exact fixes.** Add the missing cull/replacement/arrival fields to `herdStatus` and `buildObservation`, plus a `get_housing_status` tool and a `preview_cull` dry-run.
