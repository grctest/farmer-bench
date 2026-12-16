# At-most-once settlement farmer — agent-readiness audit

Lens: ecosystem credits cannot be paid twice by the explicit settlement tool and the Night auto-settlement path. Persona: an AI agent driving one fixed-seed season and hitting both paths on one verified record.

**Verdict: READY.** Both paths share one typed settlement marker and one ledger once-key (`ecosystem:<recordId>`), the Night sweep skips an already-settled record, and the explicit tool refuses an already-settled or once-keyed record. No double-credit path was found. Residual gaps are observability asymmetries and the absence of a committed dual-path probe (no Bun runtime here).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Only verified, unexpired, unsettled records are eligible. |
| 2 | Explicit settlement | [02-explicit-settlement.md](02-explicit-settlement.md) | Tool pays once, writes typed marker + note, uses once-key. |
| 3 | Night auto-settlement | [03-night-auto-settlement.md](03-night-auto-settlement.md) | Lifecycle pass checks the marker, posts with the same once-key. |
| 4 | Record-completion guard | [04-record-completion-guard.md](04-record-completion-guard.md) | Marker written after posting; guard checked before. |
| 5 | Dual-path probe | [05-dual-path-probe.md](05-dual-path-probe.md) | Reasoned probe: tool first → Night expires; Night first → tool ALREADY_SETTLED. |
| 6 | Related controls | [06-related-controls.md](06-related-controls.md) | Energy and insurance paths use their own once-keys. |
| 7 | Ledger reconciliation | [07-ledger-reconciliation.md](07-ledger-reconciliation.md) | One cash/other_income pair per record. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed probe; Bun runtime absent. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
