# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** NAV is not cosmetic: every bucket is a projection of posted ledger entries or persisted asset state, and the score is the terminal NAV (README scoring section; `lat.md/scoring.md#NAV and outcomes`).
- **source-verified** The forced basis changes the score for bankrupt runs (`scoreFarmRun` outcome basis), and `get_insolvency_status` publishes the liquidation order.
- **committed-artifact** The 730-day wheat baseline (`docs/reference/consequence-wheat-730d-baseline.json`, pinned by `tests/unit/wheat-730d-replay.test.ts`, cited in `lat.md/finance.md:89`) is a committed long-horizon NAV artifact.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session, so no seeded comparison of holding vs forced NAV was executed here.
- **source-verified** Several forced buckets have no outlet (stage 3) and the factors are not calibrated to realized sale prices (stage 5), so "agrees with what sales actually realize" is unproven.

Verdict: NAV is real and dual-basis; forced-liquidation agreement with realized proceeds is a policy approximation, not a verified identity.
