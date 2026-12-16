# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Bounded recovery: dryer cap, repair gain, residue NAV cap, treatment withdrawal.
- Guard paths: registered domain codes; provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support sound; economics is gate 9.
