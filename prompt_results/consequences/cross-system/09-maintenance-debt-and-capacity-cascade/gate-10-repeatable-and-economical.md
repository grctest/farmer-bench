# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonicalHash` via `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Bounds: wear cap, hazard caps, upkeep yearly cap.
- Guard paths: registered domain codes (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`); provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support sound; economics is gate 9.
