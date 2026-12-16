# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the trust signal drove real decisions, or is the mechanic cosmetic?

## What works

- Rumour generation is deterministic per seed/day and observable in every `get_observation`, so a reviewer can reproduce exactly what the agent saw.
- Event attendance is persisted state with a fee and owner hours, so the spend is auditable in the ledger and the flag list.
- The town-board row deliberately publishes `reliabilityBasis: 'published-tag-band'` and `trackRecord: 'not-recorded'` rather than implying measured accuracy.

## What is broken or missing

- No counterfactual lane or calibration band prices knowledge flags or rumour reliability, so there is no committed evidence that either changes an outcome. The 120-lens reference set in `docs/reference/scripted-year-baseline.json` has no rumour/flag lens (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- Without a track record, the "trust signal" is a static prior; a full-year run cannot show it improved a decision.

## Evidence

- Committed-artifact: counterfactual lens registry (`COUNTERFACTUAL_LENSES`) contains no rumour/flag seam. Source-verified: `info-network.ts` town-board fields. No full-year run executed in this audit.
