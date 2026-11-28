# Stage 8 — Settlement and evidence

**Committed artifact (committed-artifact).** None of the 12 seed-1 scenarios in `docs/reference/scripted-year-baseline.json` opens or settles a negotiation; `src/farmbench/runner/scripted.ts` never calls a negotiation tool. There is no committed artifact for a multi-round convergence, an in-band cash delta or a caller-price/band rejection (finding F-01).

**Verified reality.** The mechanic is not cosmetic: reservation is seed/state-derived, concessions are geometric and used by live rounds, the band blocks out-of-band prices, and settlement posts cash at the engine agreed price with buyer reputation updated. Redaction is verified in `advanced-systems-negotiation.ts:8-42` and by the seed-1 status read. The only functional defect is the thin provider schema; the remaining gap is evidence coverage.

**Fix (F-01).** Add `negotiated_sale`: open a session, submit several offers, assert convergence, settle in band with cash/`ignoredPriceCents` deltas, and attempt a caller `priceCents` override outside the band asserting `VALIDATION_ERROR`.

Grounding: `lat.md/cli-and-operations.md` (reference year), `lat.md/scoring.md`, `lat.md/marketing-channels.md`.
