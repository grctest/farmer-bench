# Stage 7 — Profit

Compare managed vs neglected reproduction under one fixed seed.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Full reproduction + sale surface. |
| Reachable | Same prerequisites. |
| Executed | Mechanism verified in Stages 2–6. |
| Effective | Not established at runtime. |
| Observable/recoverable | Herd status, sale gates. |
| Settled/durable | `scoreFarmRun`, forced-liquidation value; not re-probed. |
| Repeatable/economical | **Not verifiable** without a dispatcher probe. |

## Per-stage trace

- **Source symbol:** `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`,
  `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs`,
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified for the mechanism; **not re-probed** for
  the economic outcome.

## Result

**Economic result: not established.** Surviving head, service/assist/neonatal
costs, growth, sale receipts, herd NAV and forced liquidation cannot be netted
from source alone, and no fixed-seed run was authorized. A second reproductive
cycle and year-boundary births are likewise not re-probed.
