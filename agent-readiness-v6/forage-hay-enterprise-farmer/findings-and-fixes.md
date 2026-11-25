# Findings and fixes — forage and hay enterprise farmer

Severity-ranked. Every fix names a current source file and symbol. Regression scenarios are proposed, not executed.

| ID | Severity | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F23-01 | Medium | 1, 7 | `manage_forage action=status` publishes windrow/lot/test/budget data but not the eligible `FORAGE_CROPS` set (only `alfalfa`) or the `FORAGE_STORAGE` bands; the agent learns eligibility only through `UNKNOWN_PRODUCT` rejections. | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (`status` case), `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#FORAGE_STORAGE` | Add `eligibleCrops: Object.keys(FORAGE_CROPS)` and `storageOptions: FORAGE_STORAGE` to the `status` data payload, or expose them via `get_profit_levers`. | Query `manage_forage status` and read the published alfalfa-only crop set and four storage bands. | Schedule a non-forage crop id and assert a specific `UNKNOWN_PRODUCT` that names eligible ids. | None mapped. |
