# Stage 11 - Profit, invariants and repeatability

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Year boundary | demand settlements keyed by year; rollover snapshot pins counters/culls/keys | `engine/flower-enterprise.ts:544-580` | source-verified |
| Second season | settlements and postings accumulate by `yearIndex` | `flower-enterprise.ts:285`, `:606-620` | source-verified |
| Invariants | `assertStateInvariants` covers inventory/ledger/structure state | `engine/state/invariants.ts` | source-verified |
| Cooler persistence | infrastructure asset persists across ticks | `engine/infrastructure-assets.ts` | source-verified |
| 365-day flower run | not executed | - | not re-probed |

## Trace

The rollover snapshot is replay-stable and proves counters, culls and settlement keys can survive a year boundary. Postings and settlements are year-scoped, so a second season does not overwrite the first. But a full year cannot be reconciled today because the enterprise margin omits seed, fertility, hire, packaging and settled cull costs, and because partial sales destroy inventory. A 365-day run is therefore not attempted; even if it ran, its margin would not be trustworthy.

## Economics

Not established, and not just for lack of a run. The catalog gross (12,000 bunch/ac x 650c) is a paper figure; the budget that would turn it into margin is incomplete. Technical support is partial, economic viability unproven.

## Verdict

**Partially functional / not verifiable economically.**
