# Stage 1: Identity, catalog and acquisition

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`build_root_storage` is an operations-domain entry (`src/farmbench/tools/registry/operations.ts#operationsToolEntries`) that debits cash and owner hours and mints one `ROOT-STORAGE-n` id; `store_root_crop` and the load actions are storage-domain entries (`src/farmbench/tools/registry/storage.ts#storageToolEntries`).

## Entity-specific checks

- Repeated builds cannot mint duplicate ids or free capacity.
- `ROOT-STORAGE-n` and `ROOT-STORE-n` are not competing aliases for the same store.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
