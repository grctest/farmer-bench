# Stage 03 — Hauling, composting and land return — compost windrow

Gate classification: **Executed Pass; Effective Partial (F-12, F-03)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `COMPOST_FINISHED_SHARE = 0.55` | `manure-storage.ts:52` |
| source-verified: `applyFinishedCompost` delegates to `applySoilAmendment` | `manure-storage.ts#applyFinishedCompost:678`, `soil-amendments.ts#applySoilAmendment:99-160` |
| source-verified: amendment cost 4,200¢/acre and 18 kg N/ha credit | `soil-amendments.ts#AMENDMENT_PROFILES.compost:14-23` |
| source-verified: nutrients use hardcoded beef profile | `manure-storage.ts:680-686` |
| source-verified: windrow removed on success | `manure-storage.ts:700-707` |
| source-verified: lot resale double-credit route remains | `tools/registry/manure.ts#sellBulkLot:104-116` |

## Full implementation trace

Public tool/action: `manage_manure action:pile|turn|apply`; `apply_manure` for direct herd manure.

Schema/registration: one `manage_manure` entry; all handler aliases admitted.

Availability: `apply` requires a cured windrow and a known field; `applySoilAmendment` requires cash ≥ 4,200¢/acre and <6 amendment records.

Handler → engine mutation: `applyFinishedCompost` calls `applySoilAmendment` (fertilizer debit / cash credit, dated amendment record), computes nutrients for `beef_cow_calf` on `feedstockKg × 0.55`, applies scaled N/P/K via `applyNutrients`, then filters out the windrow.

Scheduler/Night: no scheduler binding; cure at Night only.

Observation/alert: cured alert; no amendment-specific alert.

Ledger/NAV/settlement: one balanced `applySoilAmendment` posting; `applyNutrients` changes soil state read by agronomy; no double posting on this route.

Invariants: `assertManureStorageState` ensures windrow exists until applied; soil invariants validate N/P/K bounds.

Evidence class: source-verified; no runtime probe.

## Conclusion

Finished compost genuinely moves into field soil and cash, but the nutrient basis ignores the feedstock species, 45% of feedstock mass is implicitly discarded by `COMPOST_FINISHED_SHARE` without shrink accounting, and the application route has no setback/winter check.
