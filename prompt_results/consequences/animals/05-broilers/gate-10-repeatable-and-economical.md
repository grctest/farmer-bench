# Gate 10 - Repeatable and economical

A second batch must reach a terminal state without harness faults; guard paths
must fail safely; support cost must be separate from economic viability.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `buy_livestock` again after a sale; `manage_poultry register/set_eggs/place`; `process_livestock`
| Registration/availability predicate | Housing and species cap free after the first batch leaves; herd removed at head 0
| Handler | `buyLivestock`, `poultryToolEntries`, `advanceLayerProgramNight`
| Engine mutation | New herd or merged herd; `compactPoultryBatches` folds terminal batches so twelve lifetime batches cannot lock the incubator
| Scheduler/Night caller | Night passes
| Persisted state | `poultryCycle.batches`, herd head/value
| Observation/alert | `poultry:eggs_per_batch` planning hint; batch status
| Recovery action | Archive finish batches by setting more eggs
| Buyer/disposal gate | Same sale gate for batch two
| Ledger/NAV settlement | Same paths as gate 9
| Exact source symbol | `src/farmbench/engine/poultry.ts#compactPoultryBatches` (:235-291); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (:1854-...)
| Evidence class | source-verified (no runtime)

## Assessment

**Not verifiable without runtime; source support partial.** The incubator compaction and cap guards are written to fail safely (`VALIDATION_ERROR` before charging unplannable eggs), and a herd at zero head is removed so a new purchase creates a fresh herd. But a `finish` broiler batch is only archived when another egg set happens, and a second placement into a herd that still holds older birds corrupts the herd age/weight stamps (H1), so a naive second batch is not isolated. Economic viability is not asserted: support cost (care, brooder, litter, disposal) is separate from the provisional meat margin, and the audit did not run the economy.
