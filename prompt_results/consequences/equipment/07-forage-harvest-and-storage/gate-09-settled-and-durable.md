# Gate 9 — Settled and durable

Verdict: **Partially verified**.

Combustion loss posts one balanced ledger entry (`src/farmbench/engine/forage.ts:764-780`). Testing posts a paid entry (`:1364`). Forage inventory consumption uses `consumeInventoryQuantity` (`engine/storage-logistics.ts:864`), which throws on over-draw rather than minting. NAV is `computeNav` (`engine/scoring.ts:777`).

Dual-hook/replay idempotency for forage completion was not traced in this audit; no double-post was proven or disproven. Marked not re-probed.
