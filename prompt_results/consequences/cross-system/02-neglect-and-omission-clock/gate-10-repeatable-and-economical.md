# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform` is seed/stream/day/phase/index addressed; canonical hashing `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed system set: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Long horizon: `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` = 1,460; multi-year arithmetic uses `#absoluteRunDay`.
- Safe guards: domain refusals are registered (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`); provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support is sound; economics is the separate gate-9 result.

A second cycle is expected to reach the same clocks because every clock is a pure function of persisted stamps and the clock; this is not a runtime claim.
