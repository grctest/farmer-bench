# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; canonical hash `src/farmbench/core/canonical.ts#canonicalHash`; pen draws addressed by herd id, head index and tick (committed-artifact, `lat.md/livestock.md`).
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Replay-safe ids: `src/farmbench/core/ids.ts#uniqueNoticeId`, `#stableNoticeId`, `#nextSequenceAfter`.
- Guard paths: registered domain codes (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`); provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support sound; economics is gate 9.
