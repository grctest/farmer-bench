# Bankruptcy terminal freeze — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: bankruptcy freezes settlement and blocks post-termination calls identically in snapshots, dispatcher and scoring.

**Verdict:** `bankruptcyReason` is a single authority shared by scoring, observation, snapshots and phase control; the dispatcher guard is applied on both invoke paths. Gaps are agent observability, stale guard-precedence docs, snapshot outcome markers and a silent caller-outcome override.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | No terminal/bankrupt status in `Observation` |
| 2 Trigger | [02-trigger.md](02-trigger.md) | `bankruptcyReason` single authority |
| 3 Settlement freeze | [03-settlement-freeze.md](03-settlement-freeze.md) | NAV basis forced; settlement blocked by guard |
| 4 Dispatcher block | [04-dispatcher-block.md](04-dispatcher-block.md) | Both invoke paths share `invokeToolCore` |
| 5 Snapshot freeze | [05-snapshot-freeze.md](05-snapshot-freeze.md) | Forced NAV, no explicit outcome marker |
| 6 Caller override probe | [06-caller-override-probe.md](06-caller-override-probe.md) | Caller `completed` overridden silently |
| 7 Consistency probe | [07-consistency-probe.md](07-consistency-probe.md) | Three paths agree on bankrupt basis |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Freeze holds; partial observability |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 5 findings, severity-ranked |

Key docs: `lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-internals.md#Failure classification`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, plus root `README.md`.
