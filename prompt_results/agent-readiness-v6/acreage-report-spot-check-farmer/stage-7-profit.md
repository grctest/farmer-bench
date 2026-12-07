# Stage 7 — Profit

Compare accurate vs sloppy reports under one fixed seed.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Full reporting surface. |
| Reachable | Same prerequisites. |
| Executed | Mechanism verified in Stages 2–6. |
| Effective | Not established at runtime. |
| Observable/recoverable | Readout and notices. |
| Settled/durable | `scoreFarmRun` dual-basis NAV; not re-probed. |
| Repeatable/economical | **Not verifiable** without a dispatcher probe. |

## Per-stage trace

- **Source symbol:** `src/farmbench/engine/programs.ts#postFsaArcPlc`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified for the mechanism; **not re-probed** for
  the economic outcome.

## Result

**Economic result: not established.** Eligibility, spot-check withholding,
sequestration, receivable timing and dual-basis NAV cannot be netted from source
alone, and no fixed-seed run was authorized. A second filing/payment cycle and
year-boundary keys are likewise not re-probed.
