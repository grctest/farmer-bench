# Stage 6 — Reserves (v4)

**Fixed since v3 (PG-4).** Cover-grazed forage now credits both `feedReserveKg` and `feedReserveValueCents` in `src/farmbench/engine/intercropping.ts:322-333`, so `feedQualityFromValue` (`src/farmbench/engine/livestock-reserves.ts:55-69`) no longer derates grazed feed to 0.5.

**Still-open.** PG-3: the paddock/housing graze path (`src/farmbench/tools/registry/housing.ts:366,514`) still drops `intakeKg` without crediting the herd. PG-7: `mortalityCheck` (`src/farmbench/engine/livestock.ts:149-157`) still treats zero reserve as total shortage while regrowth (`:340-380`) outpaces per-phase offtake (`livestock-tick.ts:539-566`), so standing grass alone cannot sustain a herd. PG-6: `reserveCoverageDays` (`livestock-reserves.ts:240`) remains dead though `reserveQualityReport` is now wired. Source-verified, runtime not re-probed.

**Fix.** Credit paddock intake to reserves; pass `pastureFeedKgPerHead` into feed sufficiency and calibrate regrowth/offtake; wire cover days into status. See `findings-and-fixes.md#PG-3/#PG-7/#PG-6`.
