# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform` seed/stream/day/phase/index; canonical hash `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Bounded: lot caps, dryer cap, storage capacity (`src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`), pest population bounds.
- Guard paths: registered refusals (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`); provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support is sound; the economic result is positive (degraded lots discounted, not relabelled).
