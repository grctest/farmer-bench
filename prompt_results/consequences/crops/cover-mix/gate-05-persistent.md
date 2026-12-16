# Gate 5 — Persistent (cover_mix)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- An unterminated stand persists across Day 365 (clock-only rollover; no `cropStand` clearing) and blocks a follower planting through the existing-stand guard (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- Residue state, `weedSeedbank`, lost N/quality legacy and the service-credit ledger memo persist across rollover; the per-field-year memo key is the idempotency watermark.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `cover_mix` entry, so an unterminated cover writes no named carry-over marker even though it remains standing.

Evidence: source-verified.
