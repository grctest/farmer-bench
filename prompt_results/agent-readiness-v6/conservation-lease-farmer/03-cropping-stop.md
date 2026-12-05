# 03 Cropping stop — Partially functional

Evidence class: **source-verified** (gate tracing); yield double-count magnitude **not re-probed**.

| Tool/schema | Registration | Handler/gate | Mutation | Night caller | State | Observation | Ledger | file:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `plant_field` planting gate | field-work entries | rejects only `field.enterpriseUse!==undefined` → `PRECONDITION_FAILED`+`terminate_land_enterprise` | none on reject | n/a | `enterpriseUse` set **only when fully committed** at enrollment | rejection names enabling tool | none | `tools/registry-work-order-planting.ts:514-524`; `land-enterprises.ts:247-262` | **Partial (F2)** |
| agronomy development | tick system | `cropFullyCommittedForField = enterpriseUse!==undefined && croppingAcres<=0` skips field; zone pass filters `croppingAcresZoneIds` (first zones up to croppable acres) | field stand develops for partial fields; non-croppable zones don't advance GDD in zone pass | `createAgronomySystem` every tick | `enrolledAcres`, zones | field status croppable acres | none | `agronomy.ts:1141-1148,1219-1226,2036-2071`; `land-enterprises.ts:39-59` | Partial |
| zone-fanout cropping gate | engine helper | `planPlantFanout`/`planHarvestFanout` accept optional `croppingAcresField` → `rejectOversizedCroppingOrder` | orders exceeding croppable acres rejected per-zone | n/a | — | — | — | `zone-fanout.ts:204-222,283-301` | **Dead in tools**: grep `croppingAcresField` in `src/farmbench/tools` = no files — no tool caller passes it |
| hunting lease | enroll (stage 02) | `restrictsCropping:false` ⇒ fields unchanged (no `enrolledAcres`, no `enterpriseUse`) | cropping continues | n/a | enrollment only | duty alert (safety) | payment posted | `land-enterprises.ts:63-82,247-263` | Pass — no silent restriction |

Full-field easement: `enterpriseUse='conservation_easement'`, planting refused, agronomy skips development — **functional**. Partial easement (prompt F2, claimed resolved in current-implementation notes): current source sets `enrolledAcres` but **not** `enterpriseUse` unless croppable ≤0 (:250-262), the planting gate checks only `enterpriseUse`, and the zone-fanout acreage gate has no tool caller. A whole-field `plant_field` on a partially enrolled field therefore passes the tool gate (**source-verified**); whether harvest then yields on enrolled acres depends on the zoned vs whole-field completion path (field stand still develops in agronomy), which was not runtime-probed — hence Partial, not a quantified mint claim. Fix in F2.

Also: `perennial-blocks.ts:348` and `animal-enterprises.ts:341` refuse new blocks/ponds when `enterpriseUse` set — same full-only limitation inherits.
