# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the forecast-driven difference
landing in cash, receivables, NAV or buyer standing, or is the forecast cosmetic?

## What the source shows

- The forecast itself posts nothing: no ledger entry, no standing, no NAV bucket.
  Its only effect is the calibration evidence returned to the agent and stored in
  `info.forecastSubmissions`.
- Cash/NAV change only through a subsequent agent sale (`sellSpotLot`), which
  does not read forecasts.
- Price calibration against recorded closes is deterministic for a fixed seed
  and close history, so the *score* side is reproducible.
- There is no committed `--seed 1` artifact showing a forecast-informed sale
  beating an uninformed one; no targeted probe was indispensable, so none was run.

## Verdict

**Cosmetic for settlement, real for evidence (F1).** The forecast layer is a
scored information record, not a value-forming mechanic. Under this audit's
rule (a value that never reaches cash/receivables/NAV/standing is a finding),
that is the headline.

## Evidence

Source-verified: `engine/marketing-plan.ts`, `tools/registry/info-economy.ts`,
`engine/markets.ts#sellSpotLot`. Committed-artifact:
`lat.md/marketing-channels.md` "Marketing plans". Runtime-probed: none.
