# Stage 8 — Settlement and evidence

**Committed artifact (committed-artifact).** `docs/reference/scripted-year-baseline.json` includes `specialty_ip_malting_sale` at seed 1, but `src/farmbench/runner/scripted.ts:1172-1191` builds a lot with `specialtyIdentity: {programmeId: 'identity-preserved'}` and then calls `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot` with corn. It never calls `sign_specialty_contract`, `file_specialty_document`, `sample_lot` or `settle_specialty_contract`, so the scenario's `targetValueFlowCents` does not evidence specialty settlement (finding F-03).

**Verified reality.** IP settlement is live in source (`identityPreservedSettlementCents` → `markets-specialty.ts:1380`) and the tool is dispatcher-reachable (seed-1 `UNKNOWN_LOT` probe). The mechanic is not cosmetic: gates re-check persisted state and the premium is bounded by programme terms. What is missing is an end-to-end artifact that reconciles the premium to `cash`/`receivables`.

**Fix (F-03).** Replace the scenario steps with `sign_specialty_contract` → `file_specialty_document` → `sample_lot` → `record_isolation` → `settle_specialty_contract`; assert the premium cash delta and add a failed-gate counterfactual that posts no cash.

Grounding: `lat.md/cli-and-operations.md` (reference year), `lat.md/scoring.md`, `lat.md/compliance-trade.md`.
