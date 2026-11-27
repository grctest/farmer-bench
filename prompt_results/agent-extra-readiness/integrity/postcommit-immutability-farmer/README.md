# Post-commit immutability farmer — audit index

**Lens:** a committed ledger posting or event cannot be rewritten after commit.
**Mode:** autonomous auditor, agentic-readiness review. Persona: an AI agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, committing postings/events across phases, then attempting to rewrite committed rows.
**Evidence policy:** every claim below is **source-verified** by tracing current `src/` implementation and live callers. No runtime probe was executed: the `bun` runtime is not installed in the audit shell (`bun: command not found`), so no `--seed 1` dispatcher probe or `bun test` run is claimed. Where a fixed-seed outcome is asserted, it is derived from the traced code path and cited test source, not from execution.

## Documents (one per operational stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — committed rows not exposed with integrity metadata |
| 2. Posting commit | [02-posting-commit.md](02-posting-commit.md) | Works (fresh v10 store) |
| 3. Row parsing | [03-row-parsing.md](03-row-parsing.md) | Works; legacy NULL-hash rows are a gap |
| 4. Event commit | [04-event-commit.md](04-event-commit.md) | Works (same path as postings) |
| 5. Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Rejected on write for post-watermark rows; pre-watermark rows untested |
| 6. Tamper evidence | [06-tamper-evidence.md](06-tamper-evidence.md) | Works; migrated legacy rows unverified |
| 7. Replay read | [07-replay-read.md](07-replay-read.md) | Works |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Enforcement live, observability partial |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/persistence.md`, `lat.md/validity.md`, plus root `README.md` and the other non-test design docs (runner-internals, scheduler, finance, finance-night, scoring, invariants, state-seams, state-model, catalog-domains, catalog-loaders, core-primitives, etc.). `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Headline conclusion

The suspected "advisory-only" seam is **not** present on a fresh v10 store: `persistLedgerAndEvents` throws on any attempted rewrite of a committed posting/event at the same id, and `parseSnapshotRow` / `parseHashedRow` fail reads closed on hash mismatch. The real defects are (1) migrated pre-v10 rows keep NULL row hashes and are never verified or backfilled, (2) the watermark-bounded slice skips re-verification of pre-watermark rows, and (3) an agent has no public tool that surfaces state hashes, row hashes or watermarks, so immutability cannot be observed from the tool surface.
