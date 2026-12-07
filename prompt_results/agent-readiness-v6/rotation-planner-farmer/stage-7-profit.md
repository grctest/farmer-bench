# Stage 7 — Profit

Compare diverse vs tight sequences under one fixed seed.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Full rotation surface. |
| Reachable | Same prerequisites. |
| Executed | Mechanism verified in Stage 5 (penalties live). |
| Effective | Not established at runtime. |
| Observable/recoverable | Pathogen pressure readout, lot grade/value. |
| Settled/durable | `scoreFarmRun`, dual-basis NAV; not re-probed. |
| Repeatable/economical | **Not verifiable** without a dispatcher probe. |

## Per-stage trace

- **Source symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `src/farmbench/engine/harvest.ts#harvestToInventory`.
- **Evidence class:** source-verified for the mechanism; **not re-probed** for
  the economic outcome.

## Result

**Economic result: not established.** A diverse vs tight sequence cannot be
priced from source alone, and no fixed-seed run was authorized. Second-season
repeatability, four-season history bounds at a year boundary and terminal
settlement are likewise not re-probed.
