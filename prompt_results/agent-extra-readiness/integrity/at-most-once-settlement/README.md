# At-most-once settlement farmer — audit deliverables

**Lens:** ecosystem credits cannot be paid twice by the explicit settlement tool and the Night auto-settlement path.

**Overall verdict:** **PASS WITH ROBUSTNESS FINDINGS** — no double credit was observed at seed 1; the lens passes. Residual findings concern duplicated guard logic, payment-source divergence, and silent Night duplicates.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Orientation](01-orientation.md) |
| 2 | [Explicit settlement](02-explicit-settlement.md) |
| 3 | [Night auto-settlement](03-night-auto-settlement.md) |
| 4 | [Record-completion guard](04-record-completion-guard.md) |
| 5 | [Dual-path probe](05-dual-path-probe.md) |
| 6 | [Related controls](06-related-controls.md) |
| 7 | [Ledger reconciliation](07-ledger-reconciliation.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| A1 | Medium | `credits settled` guard duplicated across three paths |
| A2 | Low | Auto paths pay differing payment sources; stored quote unvalidated |
| A3 | Low | Night duplicate attempts emit no idempotency notice |

## Now-fixed (were open in the prior audit)

- **Lens passes:** seed-1 probe posted exactly one `credits settled` posting and one cash credit per verified record; a second sweep added zero postings and zero cash.
- **Stale F2 partial fix:** `financial-lifecycle.ts:257-260` now recomputes payment from the catalog program (previously the stored quote); `ecosystem-markets.ts:501` still uses the stored quote — residual A2.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
