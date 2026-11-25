# Findings and fixes — root-crop storage farmer

Severity-ranked. Every fix names a current source file and symbol. Regression scenarios are proposed, not executed.

| ID | Severity | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F24-01 | Medium | 5, 7 | Root profile `short_term_holding_hours` (potato 168–336 h, sugar beet 240–720 h in `grain-handling.json`) is used only by `rootHoldingDays` for sugar-beet curing days; stored root lots that exceed the catalog holding window get only generic Night shrink and no catalog-derived holding-window warning. | `src/farmbench/engine/crop-quality.ts#rootHoldingDays`, `#advanceStoredCropQuality`, `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`store_root_crop`), `src/farmbench/catalog/data/grain-handling.json` | Export a per-crop holding-window helper and emit a `ROOT_HOLDING_WINDOW_EXCEEDED` observation/alert from `advanceStoredCropQuality` or `store_root_crop` when elapsed days exceed the catalog window, with an enabling sale tool. | Store a root lot within its catalog window and assert no holding warning. | Store past the window and assert a specific alert naming the exceeded hours and the sale enabling tool. | None mapped. |
