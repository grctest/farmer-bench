# Stage 11 — Profit, invariants and repeatability

Verdict: **Not functional** and economic result **not verifiable**. No four-cut bunch revenue, per-zone labour/cutter/cooler/grading cost or second-season cut-counter/grade state exists to reconcile.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower zone tool chain |
| Reachable | Fail | No flower crop/zones |
| Executed | Fail | No cut |
| Effective | Fail | No bunch/grade state |
| Observable and recoverable | Fail | No readouts |
| Settled and durable | Fail | No cash/NAV |
| Repeatable and economical | Fail | No first season, therefore no second |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Horizon is fixed | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` | 365 days / 1460 ticks | source-verified |
| Zone machinery is realism-gated | `lat.md/architecture.md:23`, `lat.md/spatial-realism.md:5` | Standard runs never allocate zones | committed-artifact |
| Tick/invariants/scoring are live | `runTick:80`, `assertStateInvariants:102`, `computeNav:757` | Generic | source-verified |
| Reference profit is whole-farm | root `README.md:3` | Scripted seed-3 result; not a zone evaluation | committed-artifact |
| Flower features absent | full `src/` search for `cut_flowers`, `sunflower_flowers`, `florist`, `cutCount` | Zero matches | source-verified |

## Full trace

1. **Public tool/action + schema.** No flower zone tool chain.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower zone handler.
4. **Engine mutation.** None.
5. **Scheduler / Night caller.** No flower zone work order.
6. **Persisted state + invariants.** No flower zone state to carry forward.
7. **Observation / alert.** None.
8. **Ledger / NAV settlement.** No flower zone cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**, artifacts **committed-artifact**; no **runtime-probed** season.

## Findings

All 12 findings converge here. Keep bunch units distinct from bushels in any reconciliation; report technical support and economics separately; do not infer zone profitability from the scripted reference. See `findings-and-fixes.md` and `verification.md`.
