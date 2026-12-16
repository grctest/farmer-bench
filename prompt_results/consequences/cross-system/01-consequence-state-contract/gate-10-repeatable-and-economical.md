# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: seed-addressed draws through `src/farmbench/core/rng.ts#uniform` keyed by `(seed, stream, day, phase, index)`; canonical hashing via `src/farmbench/core/canonical.ts#canonicalHash`.
- System set is fixed and order-asserted: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Long horizon: `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` = 1,460; the 730-day wheat baseline is committed at `docs/reference/consequence-wheat-730d-baseline.json` with a replay test (committed-artifact, `lat.md/finance.md`).
- Guard paths fail safely: provider errors end the day rather than throw (`src/farmbench/providers/session.ts#runProviderDay`); domain refusals are registered codes (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`).
- Technical support vs economics: support is the harness/determinism result (sound); economics is the NAV outcome (partially sound, see gate 9).

No second-cycle harness fault was found in source; this is not a runtime claim.
