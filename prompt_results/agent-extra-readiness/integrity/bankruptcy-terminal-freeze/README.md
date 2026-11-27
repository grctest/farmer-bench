# Bankruptcy terminal freeze farmer — audit index

**Lens:** bankruptcy freezes settlement and blocks post-termination calls identically in snapshots, dispatcher and scoring.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) season, driving the farm into bankruptcy, then attempting further settlement/tool calls through the dispatcher and inspecting snapshot and scoring outcomes via the cited guard/scoring harnesses, including a caller-supplied `completed` outcome.
**Evidence policy:** all claims **source-verified** from current `src/` and cited test source. No runtime probe executed (`bun` unavailable); no `--seed 1` dispatcher run or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — basis visible, reason/status not |
| 2. Trigger | [02-trigger.md](02-trigger.md) | Works — single authority |
| 3. Settlement freeze | [03-settlement-freeze.md](03-settlement-freeze.md) | Works — phase advance stops |
| 4. Dispatcher block | [04-dispatcher-block.md](04-dispatcher-block.md) | Works — both invoke paths share the guard |
| 5. Snapshot freeze | [05-snapshot-freeze.md](05-snapshot-freeze.md) | Works — forced basis |
| 6. Caller override probe | [06-caller-override-probe.md](06-caller-override-probe.md) | Rejected — bankruptcy authoritative |
| 7. Consistency probe | [07-consistency-probe.md](07-consistency-probe.md) | Works in source |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Enforcement live; observability/doc gaps |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-internals.md#Failure classification` and `#Guards, limits, and validation`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, plus root `README.md` and the remaining non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read.

## Headline conclusion

The suspected "one path keeps settling after bankruptcy or a caller can override the outcome" seam is **not** source-verified. `bankruptcyReason` is a single authority used by the dispatcher guard, phase advance, scoring, observation basis and snapshot basis; `scoreFarmRun` overrides a caller-supplied `completed`; and the persisted score path calls that same function. The remaining defects are agent observability (no bankruptcy reason/blocked-call status in `Observation`, `get_credit_status` or `get_lender_status`) and stale guard-precedence documentation (`runner-internals.md` says direct/dispatcher paths have different bankruptcy precedence, but both now funnel through `invokeToolCore`).
