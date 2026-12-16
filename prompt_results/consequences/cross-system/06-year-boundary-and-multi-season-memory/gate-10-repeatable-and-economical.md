# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash`.
- Year arithmetic: `src/farmbench/core/calendar.ts#absoluteRunDay`, `#DAYS_PER_CROP_YEAR` (365), `#TICKS_PER_CROP_YEAR` (1,460).
- Fixed system order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Long-horizon evidence: a committed 730-day wheat baseline and replay test exist (committed-artifact, `lat.md/finance.md`).
- Guard paths: domain refusals registered; provider errors end the day.
- Technical support sound; economics is gate 9.

The 730-day continuation is expected to be deterministic from absolute ordinals; it was not executed here.
