# Stage: basis parity

Design intent: `lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth and the score always returns both bases. The prompt asks that terminal-liquidation and holding NAV are reported without a hidden uplift.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `navFor(state, basis)` (`src/farmbench/engine/state/nav.ts:33-36`). |
| Reachable | Yes | status tools and score breakdown. |
| Executed | Yes | both bases computed every score (`src/farmbench/engine/scoring.ts:1334-1345`). |
| Effective | Yes | holding = par buckets, forced = haircut buckets; no bucket is higher in forced than holding. |
| Observable/recoverable | Yes | both published in the breakdown. |
| Settled/durable | Yes | same-state scoring shares one fold per basis (`:1330-1333`). |
| Repeatable/economical | Yes | pure. |

## Per-stage trace

- **Basis read:** `navFor` delegates to `computeNav` or `forcedLiquidationBreakdown` (`nav.ts:33-36`).
- **Bucket parity:** every forced factor is <= 1 (`scoring.ts:1084-1110`), so forced <= holding per bucket except where a bucket is absent.
- **Adjustments:** `npcCapacityNavAdjustmentCents` is applied to each basis separately (`:1346-1360`).
- **Par buckets:** margin, receivables, prepaid, coop equity, land-enterprise payments and contracted lease rent settle at par in the forced basis (`:1093-1109`), by documented decision (they are cash-like claims, not saleable assets).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/state/nav.ts#navFor`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified.

## Notes

No hidden uplift was found: the forced basis is never above the holding basis for a saleable bucket. The par treatment of margin and receivables is recorded as a design choice (F49-2), not a defect.
