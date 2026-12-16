# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Replay-safe ids: `src/farmbench/core/ids.ts#uniqueNoticeId`, `#stableNoticeId`.
- Bounds: `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS`; archive/retention bounds `src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION`.
- Guard paths fail safely: registered domain refusals (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`); provider errors end the day.
- Technical support sound; economics is gate 9.
