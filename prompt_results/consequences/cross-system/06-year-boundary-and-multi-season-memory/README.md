# Consequence audit 06 - year boundary and multi-season memory

## Scope
Whether consequences survive phase, crop-year and day-365 rollover rather than disappearing when the clock wraps: carried debt, disease, weed seedbank, compaction and soil legacy, perennial block state, receivables/liabilities and buyer standing.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day base with a 730-day horizon for every carryover claim. Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
The state model is deliberately persistent: `FarmState` is canonical JSON with absent optional keys omitted, snapshots re-verify hashes on read (`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`), notices carry their own crop year (`src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex`), field history is bounded to four seasons, `serviceCreditPostedYearIndex` guards one-time postings, and debt/receivables live in the ledger rather than a year-local counter. But two clocks are not actually read across the boundary - deep-compaction persistence is disclosed only in an alert, and the missed-waste-collection clock is same-year gated - and a herd's confirmed episode is not re-bound after replacement.

## Technical-support result
Sound in the sampled paths; no crash, hash instability or double-post found.

## Economic result
Partially sound: a disclosed 10%/year compaction carry and a missed waste pickup are not settled across the line.

## Coverage caveats
Sampled carryover surfaces; no 730-day replay.
