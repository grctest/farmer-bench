# Stage 7 — Cost, profit and repeatability (not verifiable)

Costs and state effects are source-verified; no authorized fixed-seed second-dose/365-day comparison was run.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | inventory lot values, vet bill constants |
| Reachable | Pass | source-verified | dosing handler |
| Executed | Pass | source-verified | handlers and Night tick |
| Effective | Pass | source-verified | health/condition/survival and withdrawal change |
| Observable | Pass | source-verified | read tools |
| Settled | Pass | source-verified | cash/ledger; NAV via `scoreFarmRun`, `livestockNavValueCents` |
| Repeatable | Not verifiable | — | no fixed-seed run; committed reference seeds 1–3 unprofitable (committed-artifact) |

## Trace

Dosing consumes purchased mineral lots (prorated value), copper toxicity adds a 5,000c base + 750c/head vet bill, health/head loss reduces herd NAV, and withdrawal blocks sales for 28 days. `MAX_COPPER_DOSE_STAMPS=16` bounds retained dose stamps; withdrawal itself lives on treatments, so stamp eviction does not unblock a sale. No measured NAV delta between balanced and neglected strategies exists.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Vet bill constants | source-verified | `livestock-nutrition.ts:75-88` |
| No counterfactual | — | no probe; `README.md:3` committed-artifact |

Finding: MN-03. No **runtime-probed** claim.
