# Gate 4 — Propagating (cover_mix)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Follower field: termination returns residue and N to the soil (`coverCropNitrogenCredit`, `src/farmbench/engine/soil.ts:960`; residue-fate factors 986-1008) and the +2% quality credit reaches the successor via `rotationQualityCreditEligibleSuccessor` (`src/farmbench/engine/crop-quality.ts:636`).
- Weed pressure: `weedSeedbank` is carried to the next crop through `weedStageFromSeedbank` (`src/farmbench/engine/application-constraints.ts`); a −0.05 weed-pressure benefit is documented in the prompt but its exact consumer was not verified.
- Shared labour/equipment: interseeding and termination consume crew capacity.
- No buyer propagation: a cover lot cannot become cash, so no market channel can launder it.

Gap: a standing cover does not itself raise the weed seedbank (no seed-set clock found), so the "late termination → seed-set escape" claim is only partially true (termination-time residue factor, not standing seed set). Evidence: source-verified.
