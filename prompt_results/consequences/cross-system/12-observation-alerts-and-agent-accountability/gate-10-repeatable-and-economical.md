# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash`; prompt template identity `src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_HASH`, `#PROMPT_TEMPLATE_VERSION`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Bounded prompt: `maxObservationChars` default 12,000, floor `src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS` = 4,000, tool name cap 200, at most 8 critical alerts and 8 nearest deadlines retained.
- Guard paths fail safely: registered refusals; provider errors end the day.
- Technical support sound; economics is gate 9 (sound).
