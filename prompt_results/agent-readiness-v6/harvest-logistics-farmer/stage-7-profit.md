# Stage 7 — Profit

Whether the 365-day year rewards coordinated harvests and punishes starved
combines, overlapping crews, late cancellations, and straw mistakes.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Rewards coordination | Partial | source-verified | crew booking enables hand harvest `src/farmbench/tools/registry-work-order-harvest.ts:175-188` |
| Punishes starved combine | **Fail** | source-verified | no throughput/yield effect (`starvationRisk` alert-only) |
| Punishes overlapping crews | Partial | source-verified | overlap checked only within `manage_harvest` records (`harvest-logistics.ts:140-148`) |
| Punishes late cancellation | Pass | source-verified | `contractor-capacity.ts:456-476` |
| Punishes straw mistakes | **Fail** | source-verified | straw fate unconsumed |
| Second cycle | Not verified | — | no runtime probe |
| Terminal ledger/NAV/invariants | Not verified at runtime | source-verified invariants | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

## Separation

- Technical: mixed; two of the persona's three edges (carts, straw) do not
  affect production.
- Economic: unknown; not established by source or one seed.

Stage verdict: **not verifiable** economically; **partially functional**
technically.
