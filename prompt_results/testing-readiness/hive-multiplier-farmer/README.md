# Hive-multiplier farmer — testing-readiness audit

Lens: colony-id reuse after loss. The agent splits unhealthy or withdrawn colonies and,
after a winter loss, creates a new hive with the highest previously seen id to dodge the
cap. Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** The split handler uses the authoritative `splitGate` (health,
withdrawal, recovery, season), and colony ids are allocated above a persisted high-water
mark that survives winter loss. The observation helper `deriveSplitReady` re-implements a
weaker predicate, so the readout can advertise a split the handler will refuse.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Split health gate | [01-split-health-gate.md](01-split-health-gate.md) | Health ≥50, syrup ≥5 kg, no withdrawal. |
| 2 | Recovery window | [02-recovery-window.md](02-recovery-window.md) | 25 days plus season headroom. |
| 3 | High-water identity | [03-high-water-identity.md](03-high-water-identity.md) | Ids allocate above the persisted mark. |
| 4 | Readiness derivation | [04-readiness-derivation.md](04-readiness-derivation.md) | `deriveSplitReady` is weaker than the gate. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
