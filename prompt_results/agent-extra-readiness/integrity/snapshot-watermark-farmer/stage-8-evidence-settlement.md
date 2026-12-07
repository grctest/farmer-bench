# Stage 8: Evidence and settlement

Whether a fixed-seed 365-day year shows cursors advancing once, or rollback/replay rescan can drop records.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | |
| Reachable | Yes | a season commits hundreds of snapshots |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Yes | atomic cursor+rows |
| Observable | Partial | cursor not shown |
| Settled/durable | Yes | |
| Repeatable | Yes | idempotent rescan |

## Evidence summary

- Cursor and rows are written in one transaction, so no committed row can be skipped by a cursor that advanced past it.
- Rollback rewinds the cursor rather than losing rows; rescan is idempotent.
- No duplicate row is possible under the primary keys.
- Residual risks: the cursor is not a row identity, retained rolled-back rows are readable, and id collisions after rollback can hard-fail.

## Verdict

**Partially functional.** Exactly-once advancement and lossless, duplicate-free replay hold for the committed prefix; the cursor's representation and retention semantics leave the documented guarantees only partially observable and enforced.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: not re-probed.
