# Sharded-parity farmer — agent-readiness audit

**Lens:** the reference/sharded night-close parity harness actually compares two real
implementations and publishes a trustworthy result. Persona: an AI agent playing a fixed-seed
(`--seed 1` default) season through the public tool surface and running the named
`runPerformanceProfile` / `scripts/bench/parallel-bench.ts` harnesses.

**Verdict: READY-WITH-GAPS.** The central suspicion in this prompt is *not* confirmed: the
published `grid_night_close` sample carries a genuine two-implementation, bit-identity verdict
(`Object.is` over `nightCloseSync.value` vs `nightCloseShardedInline.value` at 1/2/4/8 shards)
with both values, both `hashF32` digests and worker counts, and that verdict is a real release
gate (`performanceParity.pass` gates both `--self-check` and `--collect`'s `publishable`, which
`runReleaseWorkflow` requires). Both close paths are pure computations that never touch run
state, and `referenceNightClose` is the single authority both use.

What remains is narrower: the helper actually named for parity
(`pool.ts#verifyNightCloseParity`) is callerless and tolerance-based; the runner-side notice
decides parity with a 6-decimal checksum rather than the harness's bit identity and is
advisory-only; the harness input is one field at `layers: 1`; and no public tool varies worker
count. All of these are documented below with source caller chains.

## Stage documents

| # | Stage | Document | Headline |
|--- |--- |--- |--- |
| 1 | Orientation | [01-orientation.md](01-orientation.md) | No tool varies worker count; `--seed 1` is irrelevant to parity; config flag is the only switch. |
| 2 | Reference close | [02-reference-close.md](02-reference-close.md) | `nightCloseSync` = `referenceNightClose`, workers 0, fallback true. |
| 3 | Sharded close | [03-sharded-close.md](03-sharded-close.md) | Inline shards, layer-stride snapping, sorted field/shard recombine. |
| 4 | Single shard | [04-single-shard.md](04-single-shard.md) | `input.shardCount ?? 1`; harness sweeps 1/2/4/8 explicitly. |
| 5 | Caller trace | [05-caller-trace.md](05-caller-trace.md) | Bench + validity harness + opt-in notice only; no tool/dispatcher route. |
| 6 | Cell fingerprint | [06-cell-fingerprint.md](06-cell-fingerprint.md) | `hashF32` over exact float64 bytes; bit-identity via `Object.is`. |
| 7 | Run-state effect | [07-run-state-effect.md](07-run-state-effect.md) | Neither path mutates run state; live Night close is a different function. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Real two-implementation verdict, published on the perf sample and gate-wired. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including a **Resolved since prior audit** section.

## Evidence labels

- **source-verified** — read in this checkout; all findings use this label.
- **committed-artifact** — a checked-in `lat.md` doc or script.
- **runtime-probed** — none. No tests, harnesses or dispatcher probes were executed (operator
  constraint); runtime parity behavior was **not re-probed**. Findings rely on static
  file/symbol and caller-chain evidence only.
- **historical** — the prior report in this folder, treated only as a lead.
