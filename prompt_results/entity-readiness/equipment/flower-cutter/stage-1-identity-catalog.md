# Stage 1: Identity, catalog and discovery — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

The intended `flower_cutter` catalog entry exists in current source with an exact two-crop scope; the prompt's "no entry" premise is stale.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified | See trace/evidence matrix. |
| Reachable | partial | source-verified | See trace/evidence matrix. |
| Executed | partial | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** FC-02.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Catalog entry | `catalog/data/equipment.json:741-766` — id `flower_cutter`, name "Flower cutting bar and bunching wagon", kind `mower`, `mount: tractor`, 2.4 m, 2.5 ac/h, 850000/450000/19000, `lead_time_days: 7`, `capabilities: ["harvest","cut_flowers"]`, `crop_scope: ["cut_flowers","sunflower_flowers"]`, fuel fields null. |
| Operation catalog | `catalog/equipment.ts#EQUIPMENT_OPERATIONS:29` publishes `cut_flowers`; there is no `cut_stems` and no `stemCutRate` symbol in `src/`. |
| Provider surface | `tools/registry/machinery.ts#machineryToolEntries` publishes one machinery entry set; no shadow registration for the cutter. |
| Handler / mutation | Read-only identity stage. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Exactly one `flower_cutter` catalog entry with exact `[cut_flowers, sunflower_flowers]` scope | source-verified | catalog/data/equipment.json:741-766 | present |
| Prompt's "no entry" premise | historical | prompt equipment-42-flower-cutter.md:3,46 | stale — do not assert Critical absence |
| `cut_flowers` advertised in `EQUIPMENT_OPERATIONS` | source-verified | catalog/equipment.ts:29 | present |
| `cut_stems` / `stemCutRate` literals | source-verified | catalog + engine grep | absent (FC-02) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
