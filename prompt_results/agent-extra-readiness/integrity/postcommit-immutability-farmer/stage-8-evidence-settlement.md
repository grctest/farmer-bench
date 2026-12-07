# Stage 8: Evidence and settlement

Whether a fixed-seed 365-day year shows committed rows immutable, or post-commit mutation is silently accepted or only logged.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | |
| Reachable | Yes | annual run commits many snapshots |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Yes for append path | |
| Observable | Yes | typed errors |
| Settled/durable | Yes | SQLite transaction |
| Repeatable | Yes | |

## Evidence summary

- Every phase commit is transactional (`run-store.ts:1192-1210`), so a row and its watermark become durable together.
- Rewrites are rejected by content comparison, and tampered hashed rows fail on read.
- The remaining exposure is migrated rows without digests and the watermark blind spot, neither of which is reachable through the public tool surface.

## Verdict

**Partially functional.** Post-commit immutability is enforced and tamper-evident for current-schema rows; it is incomplete for legacy rows and relies on convention for in-memory mutation of committed postings.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: not re-probed.
