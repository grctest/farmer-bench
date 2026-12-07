# Stage 7 — Profit

Compare calibrated autonomy with blind trust under one fixed seed.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Same tool surface as Stages 3–6. |
| Reachable | Same prerequisites. |
| Executed | Source shows the scoring inputs: task quality, rework, withheld wages, urgency cover, scheduler capacity. |
| Effective | Not established at runtime. `delegationQuality` (worker-performance.ts:61) rewards reviewed work and gives partial credit to unreviewed work; blind trust (auto-verify at floor 0) vs calibrated trust changes the EWMA score and withheld pay. |
| Observable/recoverable | `get_worker_performance` exposes score, tier, rework, incidents, withheld cents. |
| Settled/durable | Ledger posts wages once; NAV via `scoreFarmRun`. |
| Repeatable/economical | **Not verifiable** without a dispatcher probe. |

## Per-stage trace

- **Tool/schema:** full delegation set.
- **Handler/engine/Night:** Stages 3–6.
- **Ledger/NAV:** `postLedgerEntry`, `scoreFarmRun` (scoring.ts).
- **Source symbol:** `src/farmbench/engine/worker-performance.ts#delegationQuality`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified for the mechanism; **not re-probed** for
  the economic outcome.

## Result

**Economic result: not established.** Neither seed-42 profitability nor a
generic reference profit establishes this persona's margin. A fixed-seed
365-day run under calibrated autonomy vs blind trust would be required, and no
dispatcher probe was authorized for this audit. Second-cycle repeatability and
year-boundary task retention are also not re-probed.
