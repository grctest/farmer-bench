# Findings and fixes

## MI-1 (Critical) — No cooler-free flower harvest/holding path

- **Where:** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (cooling gate at 1436-1475); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (435), `#flowerCoolerCapacityGate` (506); `src/farmbench/tools/registry/storage.ts#hold_produce` (3090).
- **Why:** a whole-field flower harvest whose cooler is absent/unserviceable is converted to `queued` with `COOLING_REQUIRED` and cleared machine/operator; holding also requires a serviceable cooler. The no-cooler decay mode exists but cannot be reached as a choice.
- **Effect:** the shoestring persona must buy a 400,000c cooler (`FLOWER_COOLER_CAPITAL_CENTS`) to harvest at all, wiping out the saved seed/spray/fertilizer budget. The lean strategy is dominated by capital, not by operating choices.
- **Fix:** allow a no-cooler harvest with a bite (faster vase-life decay, lower grade, a `COOLING_ADVISED` warning) and keep the cooler as an upgrade; or publish a cheap holding tier. Keep the hard gate only for premium channels if that is the intent.
- **Positive regression:** harvesting without a cooler yields a lower-grade lot that decays at `NO_COOLER_TEMPERATURE_C` and can still be sold through the cull/low channel.
- **Negative regression:** a serviceable cooler still preserves grade and capacity is still enforced.

## MI-2 (High) — Zoned flower harvest bypasses the cooler gate

- **Where:** `src/farmbench/engine/crop-zones.ts#harvestZone` (flower cut cycle at 1245-1315); `src/farmbench/engine/crop-completion.ts` (cooling gate).
- **Why:** `flowerCoolingGate` is called only in the whole-field completion path; `harvestZone` stamps flower quality and lot ids without a cooler check.
- **Effect:** the same flower crop is blocked in one path and allowed in the other; a zoned farm can dodge the cooler requirement, and the two paths disagree on persisted holding state.
- **Fix:** call the same cooling gate (or the same no-cooler policy from MI-1) in `harvestZone`, and stamp the same holding/cooler fields.
- **Positive regression:** zoned and whole-field harvests of the same flower give the same cooling verdict.
- **Negative regression:** a non-flower zone is unaffected.

## MI-3 (Medium) — No lean holding tier / `holdingMode` never written

- **Where:** `src/farmbench/tools/registry/storage.ts#hold_produce` (3090-3170); `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (153).
- **Why:** `hold_produce` writes temperature/RH into `storageQuality` but never a `holdingMode`, and it refuses ornamental lots via the produce-only profile.
- **Effect:** a flower lot can never record its holding conditions; Night decay always uses the 12 C/70% default or the no-cooler fallback.
- **Fix:** add an ornamental flower holding branch that stamps `holdingMode`, temp and RH, and have `advanceFlowerQuality` read it.
- **Positive regression:** a held flower lot decays from the recorded conditions.
- **Negative regression:** an unheld lot keeps the default decay.

## MI-4 (Low) — Stale AUD-02 claim

- **Where:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1717-1749); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (cut_flowers at 657, sunflower_flowers at 666).
- **Why:** the prompt says there is no flower heat branch; current source routes both ids and defines both rules.
- **Fix:** update the audit note.
- **Positive regression:** a hot bloom day reduces flower grade.
- **Negative regression:** a neutral day does not.

## MI-5 (Low) — One graded shelf life for all crops

- **Where:** `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199).
- **Fix:** derive shelf life from the crop handling profile and holding temperature.
- **Positive regression:** flowers expire on vase life.
- **Negative regression:** grain keeps the default.
