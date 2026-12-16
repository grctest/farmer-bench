# Stage 5 — Claim status

Question: does `maltingContractClaimStatus` gate the claim with a reason the agent can read?

## What works

- **source-verified** `maltingContractClaimStatus` (`specialty-contracts.ts:456-495`) returns `missingSpec` when protein, moisture or germination is absent, `specsMet` from `maltingBarleyQuality`, and a human-readable `reason`.
- **source-verified** It is called by the specialty settlement (`markets-specialty.ts:1490-1510`) and by `fileForceMajeureRecord`-style helpers? No: its live caller is the specialty settlement; the harvest path computes quality separately.
- **source-verified** A missing spec returns `MALTING_SPEC_REQUIRED` with the band and enabling tool (`markets-specialty.ts:1440-1485`).

## What is broken

- **source-verified** The elevator outlet does not call it at all (stage 4), so the claim gate applies to only one of two malting outlets.
- **source-verified** `specsMet: null` (missing spec) and `specsMet: false` (failed spec) are distinguished in the helper, but the settlement collapses them: the elevator treats a missing report as feed (price - 40) while the specialty outlet refuses with `MALTING_SPEC_REQUIRED`. Inconsistent.

Fix: use the claim status everywhere and make missing spec a refusal (or a clearly labelled feed fallback) on both outlets.
