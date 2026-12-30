# Stage 11 — Failure modes and recovery

## Scope

Enumerate a non-empty field, insufficient cash, out-of-window prune/thin,
repeated work in one year, a NOT_BEARING harvest, a low grade, a lien-blocked
sale and a stale structure after removal. Verify each rejection is specific,
non-destructive and recoverable, and that no failed action mints a lot or cash.

**Verdict: pass.** Every refusal is specific and non-destructive (engine
functions are pure and return the original state; the ledger is only posted
after all gates). No failed action mints a lot or cash. Some recovery payloads
are thinner than ideal (see F-01 and the lien-sale detail in stage 8), but the
enabling tools are still discoverable from the engine's own error bodies or from
the readouts.

## Evidence matrix

| Failure | Code | Destructive? | Recovery | Evidence |
|---|---|---|---|---|
| Non-empty field (crop stand / pond / enterprise / energy) | `FIELD_OCCUPIED` | no | clear the occupant, then establish | `perennial-blocks.ts:421-433` |
| Field already has a block / same-year re-establish | `PRECONDITION_FAILED` | no | remove the block or wait a year | `:410-420` |
| Annual planting onto a block field | `PRECONDITION_FAILED` (`BLOCK_FIELD_OCCUPIED`, `enablingTool: remove_perennial_block`) | no | `remove_perennial_block` | `registry/field-work.ts:269-282` |
| Insufficient cash (establish / prune / thin) | `INSUFFICIENT_FUNDS` | no | raise cash then retry (no ledger post occurred) | `perennial-blocks.ts:436-438`, `:538-540`, `:594-596` |
| Out-of-window prune / thin | `PRECONDITION_FAILED` | no | retry inside `expectedWindow` (`careWindowData` publishes window + `nextOpenDay`) | `:523-525`, `:584-586`; `registry/perennial-blocks.ts:240-360` |
| Repeat prune in the same dormant season | `PRECONDITION_FAILED` | no | wait for the next season | `:526-533` |
| Repeat thin in the same crop year | `PRECONDITION_FAILED` | no | wait for the next year | `:587-589` |
| Repeat harvest in the same year | `ALREADY_HARVESTED` | no | no second lot; lot collision maps `DUPLICATE_LOT` → `PRECONDITION_FAILED` | `:970-991`, `:1042-1044`; `registry/perennial-blocks.ts:438-445` |
| Harvest while juvenile | `NOT_BEARING` | no | wait until `establishedYearIndex + 2`; `nextHarvestYearIndex` tells the agent when | `:976-983`; `perennialBlockView:1771-1774` |
| Harvest on establishment day | `NOT_BEARING` | no | next day | `:979-983` |
| Low grade (`sample`) sale | `QUALITY_REFUSED` | no | `disposePerennialFruitLot` (2,500¢ `losses` debit) is reachable through the `donate` product path, `process_harvest_lot`, or a forced-sale outlet; see F-02 for the processing bypass | `:1177-1180`; disposal at `:1256-1310`; callers `community.ts:245-262`, `value-added-processing.ts:58-68`, `market-channels.ts:242-262` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | no | `pay_off_lien` then `release_lien` | `:1181-1183`; sale handler returns `{lotId}` only (`registry/perennial-blocks.ts:466-468`), the general `get_inventory`/lien readout names the enabling tool |
| Lien-blocked removal | `SALE_REQUIRES_LIEN_RELEASE` | no | `pay_off_lien` / `release_lien`; data names `enablingTool: pay_off_lien` | `:1349-1363` |
| Missing / stale structure on removal | `UNKNOWN_STRUCTURE` | no | repair the ledger/structure row from state | `:1337-1347` |
| Selling a live block's structure | `PRECONDITION_FAILED` with `enablingTool: remove_perennial_block` | no | `remove_perennial_block` | `tools/registry/structures.ts:60-80` |
| Owner-hour cap | `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` | no | `end_day` | `registry/perennial-blocks.ts:44-70` |
| Frost at harvest | `FROST_BEFORE_COMPLETION` with `ignoredArgs` | no | wait for the frost window to pass | `registry/perennial-blocks.ts:374-399` |
| Caller overwrite of a grade/price | no such argument exists; unknown keys fail `VALIDATION_ERROR` | no | call with the documented keys only | closed schemas; `validateToolArgs` |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | all eight block tools |
| Schema | closed schemas reject unknown keys with `VALIDATION_ERROR` (`runner/tool-validation.ts:252-327`) |
| Availability predicate | phase `M`/`A`/`E`, owner-hour cap |
| Handler | `registry/perennial-blocks.ts` |
| Engine mutation | every refusal path returns `{ ok:false }` before state copy/ledger post; the handler returns the input `state` |
| Scheduler / Night caller | none |
| Persisted state | unchanged on refusal; successful recoveries persist the relevant stamp |
| Observation / alert | alerts keep naming the enabling tool until the stamp/step clears |
| Ledger / NAV settlement | no failed action posts cash, mints a lot, or moves a structure |
| Key symbols | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `perennialCapacityGate` |

## Notes

- One recoverability gap is captured in F-01: the `INSUFFICIENT_FUNDS` refusal on
  establishment returns only `{fieldId, cropId}`, with no `requiredCents`,
  `availableCents` or `enablingTool`.
- The refusal codes are specific enough for an automated agent to branch on
  (`PRECONDITION_FAILED` vs `UNKNOWN_FIELD` vs `NO_PERENNIAL_BLOCK` vs
  `NOT_BEARING` vs `ALREADY_HARVESTED` vs `INSUFFICIENT_FUNDS` vs
  `SALE_REQUIRES_LIEN_RELEASE` vs `QUALITY_REFUSED`).

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/tools/perennial-block-schemas.test.ts` (schema rejections) and `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
