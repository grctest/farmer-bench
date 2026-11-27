# Verification — transplant nursery farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench` copied during this audit.
- **committed-artifact** — non-test `lat.md/` docs (`crops#Crop development`, `plan-prompts#Crop entities`, `enterprise-economics#Varieties and soil grading`, `agent-readiness#V3 findings remediation`) and root README/CHANGELOG.
- **historical** — prior audit folders, not used as authority.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no test/check chain, CLI, dispatcher or live model was run.

## Symbol existence check (section 4)

| Cited symbol | Current owner and line | Status |
|---|---|---|
| `TRANSPLANT_CROPS` | `engine/transplants.ts:15` | present |
| `raiseTransplants` | `engine/transplants.ts:105` | present, called by `tools/registry/crop-animal-expansion.ts#raise_transplants` |
| `useTransplantBatch` | `engine/transplants.ts:190` | present, called by `tools/registry/crop-animal-expansion.ts#plant_transplants` |
| `transplantAlerts` | `engine/transplants.ts:245` | present, called by `tools/registry/greenhouse.ts:227` |
| `cropAnimalExpansionToolEntries` | `tools/registry/crop-animal-expansion.ts:63` | present |
| `createPlantingWorkOrder` | `tools/registry-work-order-planting.ts:494` | present, called by `plant_transplants` |

No cited symbol was stale or absent. `transplantWeatherFactor` (`engine/transplants.ts:182`) exists and is called by `useTransplantBatch`.

## Source-derived facts

- `TRANSPLANT_CROPS` bonuses: 0.02 (pumpkin/sugar beet), 0.015 (dry bean), 0.025 (potato); `MAX_TRANSPLANT_BATCHES=12`, `MAX_TRANSPLANT_CELLS=20000`.
- `transplantWeatherFactor` returns only `0.9`/`0.95`/`1` based on `tMinC` thresholds 0/5, and is applied solely to the establishment bonus at `transplants.ts:219-222`.
- `TransplantBatchState` (`transplants.ts:44-53`) has no health/survival field; `crop-completion.ts:920-926` stand factors do not read the transplant weather value. Therefore weather cannot reduce stand population or quality — source-verified defect F102-01.
- `crop-completion.ts:913` reads `field.establishmentBonusPct ?? field.transplantBonusPct` as `priorBonusPct`; `:1110` strips `transplantBonusPct` after settlement (single spend).
- `transplantAlerts` type has no `requires`/`enablingTool` field; greenhouse status maps only `id`/`message`/`severity`.

## Limits

No dispatcher path was executed and no 365-day season was run. Source-only reasoning establishes the inert weather mechanic and the alert/prerequisite gaps; it cannot prove a work-order path succeeds or that two transplant cycles pay back.
