# Stage 9 — Harvest execution and quality grading

**Stage question:** Is a pumpkin harvest a real hand-pick, high-labour work order (crew, hours, cash) that persists integer pounds and grades cutting/bruising/frost damage, rolls back rejected work, does not require a combine header, and reconciles nutrient export?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `harvest_field`, `manage_harvest` |
| Reachable | PASS | source-verified | window + crew + machine + cash prerequisites reported |
| Executed | PASS (source) | source-verified | completion mints one lot and posts labour |
| Effective | PASS | source-verified | pounds, grade, value and nutrients move |
| Observable & recoverable | PASS | source-verified | queued with enabling tools; rejection leaves stand intact |
| Settled & durable | PASS | source-verified | lot and ledger persist |
| Repeatable & economical | PARTIAL | source-verified | no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Hand crew required for pumpkin | `src/farmbench/engine/scheduler/capacity.ts:169-175`; `tools/registry-work-order-harvest.ts:581-604` | source-verified | PASS |
| Crew booking posts cash | `src/farmbench/engine/harvest-logistics.ts:150-194` | source-verified | PASS |
| Per-acre labour posts at completion | `src/farmbench/engine/crop-completion.ts:1591-1611` | source-verified | PASS |
| Lot quantity is integer in the stand's unit (lb) | `src/farmbench/engine/harvest.ts:811-850` (`harvestToInventory`, `Math.round`) | source-verified | PASS |
| Pumpkin bruise from stones/delay | `src/farmbench/engine/crop-completion-harvest.ts:1130-1145` | source-verified | PASS |
| Produce grade and holding state stored | `src/farmbench/engine/crop-quality.ts:1080-1110` | source-verified | PASS |
| Combine loss only when a combine is bound | `src/farmbench/engine/crop-completion-harvest.ts:800-845` (`isCombine`) | source-verified | PASS (pumpkin hand harvest does not require a header) |
| Nutrient export reconciles | `src/farmbench/engine/crop-completion-harvest.ts:609` | source-verified | PASS |
| Rejected work rolls back | `src/farmbench/engine/crop-completion.ts` harvest completion guards; work-order remains active | source-verified | PASS (source) |

## Trace

`harvest_field` → schema (`fieldId`, optional machine/settings) → `createHarvestWorkOrder` → crew gate (`HAND_HARVEST_CREW_REQUIRED`) → `activate_work_order` binds machine/operator → completion at the completed tick → `applyCropWorkOrderCompletion` → `harvestQualityOverlay` + `harvestToInventory` + `settleCropNutrientsAtHarvest` → lot appended, field stand cleared/history written, labour ledger entry → `get_storage_status`/inventory observation → NAV includes lot value → inventory/ledger invariants.

## Source-verified specifics

- Pumpkin is not `isCombine` unless an explicit combine or contractor combine is bound, so no rotor loss, cracked-grain dockage or header mismatch is invented for a hand-pick trailer.
- Careful hand-picking yields zero handling bruise from the overlay; stones and delay still bruise (`crop-completion-harvest.ts:1134`).
- The hand labour ledger memo reads "Flower cut labour (…)" even for pumpkin; the amount is correct (`costCentsPerAcre × acres / bookedHoursFactor`), only the memo is misleading.

## Gaps

- The `'rough'` hand-pick branch is unreachable (no caller passes `handHarvestHandling`), so the documented rough-vs-careful distinction is dead (Low, PK-06).
- The labour memo names flowers, not pumpkins (Low cosmetic; not separately numbered).
