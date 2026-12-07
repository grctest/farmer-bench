# Gate 1 — Triggerable and reachable

Run identity: seed 1, standard, full observability, 365-day horizon. Runtime not re-probed.

Public planting, defoliation/lift, clamp and sale paths can reach the sugar-beet
failures; flag strings alone are not counted. Verified reachability:

| Element | Evidence |
|---|---|
| Plant `sugar_beet` | Catalog window Mar 25–Apr 30 (`src/farmbench/catalog/data/crops/sugar_beet.json:12`); planting tool in `src/farmbench/tools/registry-work-order-planting.ts` |
| Late-planting loss | `PLANTING_SLOPES.sugar_beet` optimalDay 100, 0.002 early / 0.008 late, 4 °C gate (`src/farmbench/engine/timing-curves.ts:109`) |
| Calibrated tier | `CALIBRATED_PLANTING_WINDOWS.sugar_beet` optimal 91–110, late tier from 111 at 0.008/day (`timing-curves.ts:409`) |
| Final-planting void | `FINAL_PLANTING_DAYS.sugar_beet = 130` (`timing-curves.ts:964`); `finalPlantingCoverage` → `void_uninsured`, `FINAL_PLANTING_VOID_FACTOR = 0.7` (`:1032`) |
| Thin-stand replant | `REPLANT_TRIGGERS.sugar_beet` threshold 23,000, target 35,750, deadline 125 (`timing-curves.ts:575`) |
| Lift / lifter scope | `crop-completion-harvest.ts:1146` scopes on `equipmentId` containing `beet`/`lifter`; generic lift prices 6% breakage (`:1149`) |
| Clamp hold | `store_root_crop` writes `clampCondition`/`clampHoldDays` 10–30 (`src/farmbench/tools/registry/storage.ts:2204`, `:2329`) |
| Paid protection | `protect_clamp` action on `manage_storage` → `protectClampPaid` (`storage.ts:1856`, `:159`), cost `PROTECT_CLAMP_COST_CENTS = 1200` (`:150`) |
| Sale / contract | `CONTRACT_DISCOUNTED_CROPS` includes `sugar_beet` (`timing-curves.ts:1043`); fallback 0.8 (`:1111`) |

Reachable omissions: late/out-of-window plant, skipped harvest, generic lifter,
overlong/unprotected clamp, low-sugar sample lot. **Verdict: pass (source-verified).**
