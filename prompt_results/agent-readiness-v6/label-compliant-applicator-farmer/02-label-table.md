# Stage 2 — Label table (engine authority vs catalog notes)

Evidence basis: seed not drawn (source-only audit; runtime not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Evidence matrix

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Engine label table | `get_crop_protection_label` (`observe`, 1.97, `*`, read-only; optional `productId`) | single `w3ReadToolEntries` entry spread into observability; phase `*` | maps `Object.entries(CROP_PROTECTION_LABELS)` to `{...label, productLabel: protectionProductLabel(...)}` | none | none | constant, frozen-by-convention `Readonly<Record<...>>` | publishes `stageLadder`, `reiModes`, `basis`, `enablingTool` | none | `src/farmbench/tools/registry/w3-read-tools.ts#cropProtectionLabelTool`; `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` | source-verified |
| Pure checker | no public tool (helper) | n/a | `checkApplicationLabel` returns first refusal; `applicationViolationReasons` returns all | none | tool layer only | none | reason code `LABEL_VIOLATION` | none | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#applicationViolationReasons`, `#LABEL_VIOLATION_CODE` | source-verified |
| Stage ladder / helpers | published by `get_crop_protection_label` | see above | `CROP_STAGE_LADDER` = planted→emergence→vegetative→flowering→grain_fill→mature | none | `checkZoneSprayBlocks`, `observe` | none | `stageLadder`, `reiModes` | none | `src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER`, `#stageAllowed`, `#DRIFT_MIN_WIND_MPH`, `#bufferMet`, `#reiUntilTickFromHours` | source-verified |
| Catalog SKUs | no tool; catalog data | catalog loader | `crop_protection.json` five SKUs, all `base_price.unit = 'L'` | none | `createSprayWorkOrder` checks `category === 'crop_protection' && base_price.unit === 'L'` | catalog files | descriptive `notes` only | catalog price authority | `src/farmbench/catalog/data/products/crop_protection.json` | source-verified |
| Descriptive note cannot override | `spray_field` | field_work, order 15, M/A/E | `applySprayLabelChecks` reads only the engine table | none | booking | none | `warnings[]` from engine reasons | violation postings from engine kinds | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (line 85) | source-verified |

## Trace and current findings

- **Coverage — pass:** catalog crop-protection SKUs are `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic`, `fungicide-blight`; every id has a `CROP_PROTECTION_LABELS` entry with max rate, PHI, wind cap, bloom flag, rainfast, buffer, stage cut-off/window, plant-back and annual max as applicable. No catalog note is read by the gate (source-verified).
- **Coherence — pass:** `fungicide-blight` is the only crop-restricted SKU (`crops: ['potato']`, stage window `['vegetative','flowering']`); `insecticide-generic` is `restrictedUse: true`; all tests use 12-hour REI from `protectionProductLabel` (source-verified).
- **Defect LAB-08 (Low):** `protectionProductLabel` copies `maxRateLPerAcre` directly into `maxRateLbPerAcre` and `annualMaxRateLPerAcre` into `annualMaxRateLbPerAcre` with no L→lb conversion (line 815 and 816–818). `get_crop_protection_label` therefore publishes `productLabel.maxRateLbPerAcre = 2.5` for a SKU whose catalog note says "engine label maximum 2.5 L/ac". Numerically the checker is self-consistent (both the requested `rateLPerAcre` and the ceiling hold L numbers), so this is a unit-label defect rather than an exploited rate path, but an agent comparing the catalog note with the published lb field cannot reconcile them (source-verified).
- **Effective — partial:** `STAGE_WINDOW` is produced by `applicationViolationReasons` (lines 1532–1539) but has no violation-kind mapping in `work-order-label-checks.ts#violationKindForLabelReason` (`.otherwise(undefined)`) and is in neither blocking set — see LAB-07 in [05-rejection-taxonomy.md](05-rejection-taxonomy.md).
- **Settled/durable:** the table is a constant, not persisted state; postings happen only when the tool layer records violations. No NAV/ledger mutation at this stage (source-verified).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | one label read tool, published ladder and REI modes |
| Reachable | Pass | phase `*`, no prerequisite |
| Executed | Pass | real table + pure checker |
| Effective | Partial | LAB-08 unit labels; LAB-07 stage-window no-op |
| Observable and recoverable | Pass | all constraints disclosed with basis and enabling tool |
| Settled and durable | Pass | constant authority, no cross-tick mutation |
| Repeatable and economical | Not verified | no persona run |

No runtime success is claimed; all rows are **source-verified**.
