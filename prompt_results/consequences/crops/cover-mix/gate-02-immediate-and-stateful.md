# Gate 2 — Immediate and stateful (cover_mix)

Verdict: **Pass (source-derived; not re-probed).**

- Planting persists the intercrop/stand record and charges seed through `plantIntercrop` (`src/farmbench/engine/intercropping.ts:157`).
- Competition applies through `intercropFactor` (`intercropping.ts:494`) only for the first 60 days, then returns 1.
- Grazing consumes forage and returns manure as persisted herd/soil state (`grazeCoverCrop`, 250) with rest and residual constraints.
- Termination banks the catalog N credit and residue once (`terminateIntercrop`, 427; `coverCropNitrogenCredit`, `src/farmbench/engine/soil.ts:960`; residue-fate factors `soil.ts:986-1008`).
- The service credit is posted as a ledger memo, not a UI label (`SOIL_SERVICE_CREDIT_MEMO`, read by `soilServiceCreditCents`, `src/farmbench/engine/scoring.ts:1157-1174`).

Evidence: source-verified.
