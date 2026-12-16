# Findings and fixes - dry-down moisture

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F31-02 - Medium - A partial dryer batch commits state but returns a rejection code

- **Evidence (SV):** `src/farmbench/tools/registry/storage.ts:1590-1662`: when the planned batch exceeds one window, the handler still returns a mutated `state` (merged lot quantity/moisture/value/grade, updated dryer, recorded batch, capped ledger and cash) while `code` is `CAPACITY_EXCEEDED`. The data block reports `acceptedBu`, `overflowBu`, `driedAcceptedBu`.
- **Impact:** a rejection code conventionally means "nothing happened". An agent that retries on rejection will re-plan against a lot it already dried; an agent that skips on rejection leaves the overflow wet without knowing the accepted part was processed. This is exactly the "partial-capacity result reported as full success/failure" ambiguity the prompt asks to check.
- **Fix:** return an accepted outcome code (`PARTIAL_FILL`, already in the tool vocabulary) for a committed partial batch, keep `CAPACITY_EXCEEDED` only for a pre-commit refusal, and always include `acceptedBu`/`overflowBu` plus `nextAction`.
- **Positive regression:** a 7,000 bu lot against a 5,000 bu window returns `PARTIAL_FILL`, dries 5,000, leaves 2,000 wet, and a second call finishes it with no double fuel charge.
- **Negative regression:** a zero-capacity dryer returns `CAPACITY_EXCEEDED` with byte-identical state.

## V31-01 - Low - `resolveAerationHumidity` has no production caller

- **Evidence (SV):** `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity` is exported but grep finds no caller outside its definition. The live aeration path uses `src/farmbench/engine/storage-logistics.ts#storageAirForDay`, which prefers the seeded daily weather and ignores caller overrides.
- **Impact:** a documented humidity-resolution helper is dead; readers may believe aeration uses it.
- **Fix:** delete it, or have `storageAirForDay` delegate to it so there is one humidity authority.
- **Positive regression:** aeration with a persisted weather day uses that day's RH.
- **Negative regression:** a caller-supplied RH is echoed as ignored and never changes equilibrium moisture.

## F31-03 - Low - Drying-batch queue is bounded but the overflow path can append on every retry

- **Evidence (SV):** every committed partial batch calls `recordFinishedDryingBatch` (`src/farmbench/engine/drying.ts`), and `assertDryingBatchState` rejects duplicate ids but the id derives from the batch record, so repeated partial calls create one record per window.
- **Impact:** bounded (the queue is capped), but a busy retry loop can crowd out other batch evidence.
- **Fix:** key the batch id by `lotId + startDay + targetMoisture` and merge a repeat into one row.
- **Positive regression:** two windows on the same lot-day produce one merged evidence row with accepted totals.
- **Negative regression:** a distinct lot-day still produces its own row.
