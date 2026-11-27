# Stage 14 — Profit, invariants and repeatability

Verdict: **Not functional** and economic result **not verifiable**. There is no cutter-owned cost stack, no grade-protected bunch revenue and no second-season state to reconcile; a fixed-seed run cannot reach a cutter-specific terminal outcome.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No cutter to own or hire |
| Reachable | Fail | No acquisition, no work order |
| Executed | Fail | No cut |
| Effective | Fail | No grade/cold-chain consequence |
| Observable and recoverable | Fail | No cut readouts |
| Settled and durable | Fail | No cutter cash/NAV post |
| Repeatable and economical | Fail | No first season, therefore no second season; seed-3 reference is whole-farm, not cutter-specific |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Year horizon is fixed | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` | 365 days / 1460 ticks | source-verified |
| Tick path is live | `src/farmbench/engine/tick.ts#runTick:80` | Canonical system order then invariants | source-verified |
| Scoring is live | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeNav:757` | Whole-farm NAV, no cutter bucket | source-verified |
| Reference profit is whole-farm | root `README.md:3` | Seed 3 profitable, seeds 1–2 unprofitable; scripted driver, not an AI or cutter evaluation | committed-artifact |
| Flower features absent | full `src/` search for `flower_cutter`, `cut_flowers`, `sunflower_flowers`, `florist` | Zero matches | source-verified |

## Full trace

1. **Public tool/action + schema.** No cutter tool chain exists.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No cutter handler.
4. **Engine mutation.** No cutter mutation.
5. **Scheduler / Night caller.** No cutter work order.
6. **Persisted state + invariants.** No cutter state to survive a year boundary.
7. **Observation / alert.** No cutter readout.
8. **Ledger / NAV settlement.** No cutter cash or NAV.
9. **Exact symbols / evidence class.** Source rows **source-verified**; reference row **committed-artifact**. No **runtime-probed** 365-day cutter run exists.

## Findings

All 13 findings converge here: technical support is absent and economic viability cannot be measured. Report technical support and economics separately as required; do not infer cutter profitability from the scripted seed-3 reference. See `findings-and-fixes.md` and `verification.md`.
