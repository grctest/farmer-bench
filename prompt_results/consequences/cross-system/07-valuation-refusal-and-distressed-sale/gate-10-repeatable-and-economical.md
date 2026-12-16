# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Guard paths fail safely: unregistered codes are rejected loudly (`src/farmbench/tools/tool-codes.ts#requireToolResultCode`); provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`); an unexecutable exploit probe fails closed (committed-artifact, `lat.md/validity-evidence.md`).
- Distressed valuation is bounded by `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` and `#terminalLiquidationBeatsHolding` proves liquidation cannot beat holding (committed-artifact).
- Technical support is sound; the economic result is the gate-9 partial.
