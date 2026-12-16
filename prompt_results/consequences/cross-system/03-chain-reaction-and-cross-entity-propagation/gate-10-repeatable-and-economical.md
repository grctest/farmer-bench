# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform` keyed by seed/stream/day/phase/index; canonical hashing `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Cascade bounds: `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS`/`#OVERDUE_BUMP_CAP`; `src/farmbench/engine/machinery.ts#machineBreakdownProbability` cap 0.6.
- Guard paths: domain refusals registered (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`); provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support sound; economics is gate 9.

A 730-day cascade is expected to be deterministic from absolute-ordinal stamps; not executed.
