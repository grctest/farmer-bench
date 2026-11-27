# Integrity audit prompts

These prompts test state and settlement integrity: fail-fast invariants, ledger reconciliation, id uniqueness, safe-integer quantities, at-most-once settlement, post-commit immutability, snapshot watermarks, year-boundary carry-over, catalog-reference bans and canonical replay.

| Prompt | Audit lens |
|---|---|
| [01-failfast-invariant-farmer.md](01-failfast-invariant-farmer.md) | Every mutation boundary funnels through the fail-fast invariant hub. |
| [02-ledger-cash-reconciliation-farmer.md](02-ledger-cash-reconciliation-farmer.md) | Ledger cash always equals `finance.cashCents` after any posting. |
| [03-id-uniqueness-farmer.md](03-id-uniqueness-farmer.md) | Long seasons cannot produce colliding ids across collections. |
| [04-safe-integer-quantity-farmer.md](04-safe-integer-quantity-farmer.md) | Every inventory quantity and money field stays a non-negative safe integer. |
| [05-at-most-once-settlement-farmer.md](05-at-most-once-settlement-farmer.md) | Annual or one-off payments cannot be triggered twice. |
| [06-postcommit-immutability-farmer.md](06-postcommit-immutability-farmer.md) | A committed ledger posting or event cannot be rewritten after commit. |
| [07-snapshot-watermark-farmer.md](07-snapshot-watermark-farmer.md) | Append cursors advance exactly once per commit and replay cannot skip or duplicate rows. |
| [08-year-boundary-carryover-farmer.md](08-year-boundary-carryover-farmer.md) | Paused orders, care ages and amortized records survive the day-365 boundary. |
| [09-catalog-reference-ban-farmer.md](09-catalog-reference-ban-farmer.md) | Stored state holds copied ids, never live catalog objects. |
| [10-canonical-replay-farmer.md](10-canonical-replay-farmer.md) | Canonical hashes, sealed manifests and replay frames stay bit-identical. |

| [11-schema-version-migration-gate-farmer.md](11-schema-version-migration-gate-farmer.md) | Unsupported schema versions are rejected and forward-only migrations run before reads or commits. |
| [12-closed-period-ledger-integrity-farmer.md](12-closed-period-ledger-integrity-farmer.md) | Every posting keeps double-entry balance and a closed period cannot be mutated later. |
| [13-bankruptcy-terminal-freeze-farmer.md](13-bankruptcy-terminal-freeze-farmer.md) | Bankruptcy freezes settlement and blocks post-termination calls across snapshots, dispatcher and scoring. |
| [14-collateral-lien-sale-guard-farmer.md](14-collateral-lien-sale-guard-farmer.md) | Pledged assets cannot be sold and covenant remedies change cash rather than only emitting notices. |
| [15-concurrent-rollback-snapshot-farmer.md](15-concurrent-rollback-snapshot-farmer.md) | A failing concurrent batch restores every mutable seam, with monotonic counters and no aliased grid. |

All results go to `prompt_results/agent-extra-readiness/integrity/<scenario>/`.
