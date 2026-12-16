# Bankruptcy terminal freeze farmer — agent-readiness audit

Lens: bankruptcy freezes settlement and blocks post-termination calls identically in snapshots, dispatcher and scoring. Persona: an AI agent driven into bankruptcy, then trying further settlement, tool calls and a caller-supplied `completed` outcome.

**Verdict: READY.** One predicate (`bankruptcyReason`) is shared by scoring, snapshot observation and the dispatcher; `scoreFarmRun` overrides a caller outcome to `bankrupt`; the dispatcher blocks every non-read-only, non-`reflect` call; `endPhase` returns a bankrupt run unticked; and every NAV view switches to the forced basis. The only shortfalls are the absence of a committed probe (no Bun runtime here) and the fact that `bankruptcyReason` is recomputed rather than persisted.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Terminal status and forced basis are surfaced. |
| 2 | Trigger | [02-trigger.md](02-trigger.md) | Four ordered reasons from finance state. |
| 3 | Settlement freeze | [03-settlement-freeze.md](03-settlement-freeze.md) | No tick and no mutation after bankruptcy. |
| 4 | Dispatcher block | [04-dispatcher-block.md](04-dispatcher-block.md) | `isTerminatedCallBlocked` on every call and the tool list. |
| 5 | Snapshot freeze | [05-snapshot-freeze.md](05-snapshot-freeze.md) | Observation uses the bankrupt basis. |
| 6 | Caller override probe | [06-caller-override-probe.md](06-caller-override-probe.md) | `completed` is ignored for a bankrupt state. |
| 7 | Consistency probe | [07-consistency-probe.md](07-consistency-probe.md) | All three paths call the same predicate. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Harnesses committed; no runtime probe here. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
