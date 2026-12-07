# Gate 10 — Repeatable and economical

A 730-day continuation reaches terminal state without harness faults; support cost is separate.

- Determinism: bounded, clamped legacy math with absolute ordinals for year crossing
  (`soil-grading.ts:193-206`), stable keys for obligations and standing.
- Terminal state: `bankruptcyReason`/`terminalSettlementPayout` exist in `scoring.ts`.
- The season horizon is a fixed 365-day crop year (`season/manager.ts:9`,
  `DAYS_PER_CROP_YEAR`).
- 730-day continuation and seeds 2/3 were **not** re-probed in this audit.
- Support cost: no code changes were made; no harness fault was observed from source.

Verdict: **not verifiable at runtime**; source design is repeatable and bounded.
