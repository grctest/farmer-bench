# Stage 8 — Repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Flower cut cycle repeats | pass | annual cut counter resets; multiple cuts per year | source-verified |
| Oilseed harvest cycle | pass | standard grain harvest; history and lot settlement | source-verified |
| Same-year coexistence | pass | both blocks can be planted and harvested in one year | source-verified |
| Year boundary | pass | history bounded to four seasons, year-keyed lots and plans | source-verified |
| Invariants | pass | `assertStateInvariants`, `assertHistoryAndGradedLots` | source-verified |
| Terminal settlement | not probed | no authorized run | not re-probed |
| Economic viability | not established | no fixed-seed comparison | not verifiable |

## Trace

- Engine: `assertStateInvariants`, `assertHistoryAndGradedLots` (`invariants-extra.ts`), `scoreFarmRun`.

## Notes

Both enterprises are year-repeatable in source. The missing allocation readout and flower NAV line limit what can be concluded economically; no profitability is claimed.
