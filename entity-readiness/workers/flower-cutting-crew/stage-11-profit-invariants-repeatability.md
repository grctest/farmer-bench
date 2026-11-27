# Stage 11 — Profit, invariants and repeatability

Verdict: **Not functional** and economic result **not verifiable**. No hiring, per-cut wages, overtime, PPE/filing cost or four-cut bunch revenue exists to reconcile across a season or a second season.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower crew tool chain |
| Reachable | Fail | No qualified hire |
| Executed | Fail | No cut |
| Effective | Fail | No grade/bunch outcome |
| Observable and recoverable | Fail | No readouts |
| Settled and durable | Fail | No wage cash or NAV |
| Repeatable and economical | Fail | No first season, therefore no second |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Horizon is fixed | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` | 365 days / 1460 ticks | source-verified |
| Tick/invariants/scoring are live | `runTick:80`, `assertStateInvariants:102`, `scoreFarmRun:968` | Generic | source-verified |
| Reference profit is whole-farm | root `README.md:3` | Scripted seed-3 result; not a crew evaluation | committed-artifact |
| Flower features absent | full `src/` search for `flower_cutting`, `cut_flowers`, `sunflower_flowers` | Zero matches | source-verified |

## Full trace

1. **Public tool/action + schema.** No flower crew tool chain.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler.
4. **Engine mutation.** None.
5. **Scheduler / Night caller.** No flower work order.
6. **Persisted state + invariants.** No crew flower state to carry forward.
7. **Observation / alert.** None.
8. **Ledger / NAV settlement.** No per-cut wage cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**, reference row **committed-artifact**; no **runtime-probed** season.

## Findings

All 11 findings converge here. Report technical support and economics separately; do not infer crew profitability from the scripted reference. Note the retained documentation-drift citation (`labor-management.ts` vs live `labour-management.ts`). See `findings-and-fixes.md` and `verification.md`.
