# 95 Stage 3 — Shared field and rotation

| Gate | Evidence |
|---|---|
| History write | Whole-field flower final cut writes once per crop-year (`withFieldHistoryOncePerCropYear`, `field-history.ts:82-89`; caller `crop-completion.ts:1516-1525`). Oilseed harvest writes its own row. Bounded 4 seasons (`field-history.ts:33`). |
| Rotation read | `rotationAcceptance` (`field-history.ts:138-180`): interval penalty + consecutive penalty, floor 0.7; `yearsSinceHistoryCrop` (`:100-116`). Cross-host pressure: `sunflower`, `cut_flowers`, `sunflower_flowers` all in `sclerotinia` group (`crop-quality.ts:1624-1629`) → tight flower↔oilseed succession is priced. |
| Defect MX-A | `recordCropPlan` refuses flower crops outright: `NON_BUSHEL_LOT` (`crop-plan.ts:312-314`); `cropPlanBudget` throws for flowers (`:165-169`). The shared-field planning tool is oilseed-only; flower blocks have no plan seam. |
| Defect MX-C | `ROTATION_INTERVAL_YEARS` (`crop-quality.ts:1643-1659`) has sunflower:2 but **no flower keys** → flower interval defaults 0 (`field-history.ts:148-151`). Flower-after-flower carries no interval penalty (host-group pressure still applies on other paths). |
| Defect MX-D | Final-cut history yield = last cut × cuts (`crop-completion.ts:1524`) skews the shared memory both enterprises read. |

**Stage verdict: Partial.** History is shared and cross-priced, but planning (MX-A) and
flower interval (MX-C) are missing; no double-application found (once-per-year guard verified).
