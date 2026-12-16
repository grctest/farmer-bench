# Sharded-parity farmer — agent-readiness audit

Lens: the reference/sharded night-close parity harness actually compares two implementations and
publishes a trustworthy result. Persona: an AI agent running the validity/perf harness and the
parallel bench at a fixed seed (no live model provider, no worker-count knob on the tool surface).

**Verdict: READY-WITH-GAPS.** `runPerformanceProfile` really computes both closes on one input
and records bit-identical per shard count, and both paths are pure computations that never touch
run state. But the published `verifyNightCloseParity` helper is callerless and only compares
6-decimal checksums, the opt-in shard-parity notice has no producer that enables it, and the
harness input is a single field, so the bit-identical claim is narrow.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | No tool varies worker count; config flag is the only switch. |
| 2 | Reference close | [02-reference-close.md](02-reference-close.md) | `nightCloseSync` = `referenceNightClose`, workers 0. |
| 3 | Sharded close | [03-sharded-close.md](03-sharded-close.md) | Inline shards, sorted-merge recombine. |
| 4 | Single shard | [04-single-shard.md](04-single-shard.md) | `shardCount ?? 1`; harness sweeps 1/2/4/8. |
| 5 | Caller trace | [05-caller-trace.md](05-caller-trace.md) | Bench + validity + opt-in notice only. |
| 6 | Cell fingerprint | [06-cell-fingerprint.md](06-cell-fingerprint.md) | `hashF32` of the scalar value. |
| 7 | Run-state effect | [07-run-state-effect.md](07-run-state-effect.md) | Neither path mutates run state. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Harness publishes real parity; helper does not. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
