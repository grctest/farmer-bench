# Stage 12 — Profit, invariants and repeatability

Verdict: **Not functional** and economic result **not verifiable**. No line cost, grade revenue, bouquet revenue or second-season batch state exists to reconcile.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No line tool chain |
| Reachable | Fail | No build/intake |
| Executed | Fail | No batch |
| Effective | Fail | No grade/preservation |
| Observable and recoverable | Fail | No readouts |
| Settled and durable | Fail | No cash/NAV |
| Repeatable and economical | Fail | No first season, therefore no second |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Horizon is fixed | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` | 365 days / 1460 ticks | source-verified |
| Tick/invariants are live | `src/farmbench/engine/tick.ts#runTick:80`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | Generic | source-verified |
| Reference profit is whole-farm | root `README.md:3` | Scripted seed-3 result; not a line evaluation | committed-artifact |
| Flower features absent | full `src/` search for `flower_grading_line`, `florist`, `bouquet` flower ids | Zero matches | source-verified |

## Full trace

1. **Public tool/action + schema.** No flower line tool chain.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler.
4. **Engine mutation.** None.
5. **Scheduler / Night caller.** No flower Night pass.
6. **Persisted state + invariants.** No flower batch to carry forward.
7. **Observation / alert.** None.
8. **Ledger / NAV settlement.** None.
9. **Exact symbols / evidence class.** Source rows **source-verified**, reference row **committed-artifact**; no **runtime-probed** season.

## Findings

All 12 findings converge here. Report technical support and economics separately; do not infer line profitability from the scripted reference. See `findings-and-fixes.md` and `verification.md`.
