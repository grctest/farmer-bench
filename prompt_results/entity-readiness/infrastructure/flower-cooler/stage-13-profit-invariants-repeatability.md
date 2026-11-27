# Stage 13 — Profit, invariants and repeatability

Verdict: **Not functional** and economic result **not verifiable**. There is no cooler construction cost, energy/labour stack, avoided spoilage or second-season load/setpoint state to reconcile.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No cooler tool chain |
| Reachable | Fail | No build/entry |
| Executed | Fail | No nightly decay |
| Effective | Fail | No grade preservation |
| Observable and recoverable | Fail | No readouts |
| Settled and durable | Fail | No cash/NAV |
| Repeatable and economical | Fail | No first season, therefore no second |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Horizon is fixed | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` | 365 days / 1460 ticks | source-verified |
| Tick/invariants are live | `src/farmbench/engine/tick.ts#runTick:80`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | Generic | source-verified |
| Reference profit is whole-farm | root `README.md:3` | Scripted seed-3 result; not a cooler evaluation | committed-artifact |
| Flower features absent | full `src/` search for `flower_cooler`, `cut_flowers`, `florist` | Zero matches | source-verified |

## Full trace

1. **Public tool/action + schema.** No cooler tool chain.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No cooler handler.
4. **Engine mutation.** None.
5. **Scheduler / Night caller.** No cooler Night pass.
6. **Persisted state + invariants.** No cooler state to carry forward.
7. **Observation / alert.** None.
8. **Ledger / NAV settlement.** None.
9. **Exact symbols / evidence class.** Source rows **source-verified**, reference row **committed-artifact**; no **runtime-probed** season.

## Findings

All 12 findings converge here. Report technical support and economics separately; do not infer cooler profitability from the scripted reference. See `findings-and-fixes.md` and `verification.md`.
