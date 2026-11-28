# Stage 8 — Settlement and evidence

**Committed artifact (committed-artifact).** `docs/reference/scripted-year-baseline.json` has a `specialty_ip_malting_sale` scenario, but `src/farmbench/runner/scripted.ts:1172-1191` calls `get_malting_n_guidance(corn)`, `end_phase` ×2 and `sell_spot(corn)`. It never settles a malting lot, so there is no committed in-spec-vs-feed cash delta (finding F-02).

**Verified reality.** The mechanic is not cosmetic: `maltingBarleyQuality` is called at harvest (source-verified), the report is persisted and read at sale, `maltingContractClaimStatus` gates, and both premium/discount constants reach cash through two live callers. The observation gap (F-01) means the agent sees 0 premium for a grade-only malting lot, which is the only functional observability defect.

**Fix (F-02).** Replace the scenario with an in-spec barley lot carrying a persisted harvest report → `settle_specialty_contract`, assert the 150c premium cash delta; add an out-of-spec counterfactual asserting the 40c discount and a zero-cash failed claim.

Grounding: `lat.md/cli-and-operations.md` (reference year), `lat.md/scoring.md`, `lat.md/crops.md#Crop quality and rotation memory`.
