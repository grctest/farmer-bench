# Stage 4 — Return flow

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Paths: manure haul/compost → `apply_manure` into soil nutrients; honey harvest/grading into a saleable lot.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Manure nutrients | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` | source-verified | Nutrient mass from manure quantity. |
| Manure storage Night | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | source-verified | Live Night caller for storage. |
| Finished compost | `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | source-verified | Consumed by `registry/manure-storage.ts:260`. |
| Manure tools | `src/farmbench/tools/registry/manure.ts#manureToolEntries`; `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | source-verified | Haul/apply entries. |
| Soil nutrients | `src/farmbench/engine/soil.ts#applyNutrients` | source-verified | Single nutrient ledger. |
| Amendment path | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | source-verified | Shares the ledger. |
| Honey harvest | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | source-verified | Creates honey lot. |
| Honey grade | `src/farmbench/engine/apiary-quality.ts#honeyGrade` (line 128) | source-verified | Grade from hive state. |
| Honey sale | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Withdrawal/quality gates then cash. |
| Manure invariants | `src/farmbench/engine/state/manure-invariants.ts`; `invariants-waste.ts` | source-verified | Capacity and compliance. |

## Trace

- Exposed: one entry per manure/honey action.
- Reachable: storage capacity and finished compost gates apply.
- Executed: haul moves manure, compost produces finished material, application
  raises nutrients through `applyNutrients`.
- Effective: one nutrient ledger, so manure and digestate/amendments cannot double
  credit the same nutrient.
- Observable: capacity and compliance rejections are specific and non-destructive.
- Settled: honey lot has identity, grade and withdrawal gate before sale.

## Verdict

**Fully functional (source-supported).** Manure returns to one nutrient ledger and honey becomes a graded lot with a gated sale. Runtime not re-probed.
