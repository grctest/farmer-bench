# Stage 5: Claim status

Does `maltingContractClaimStatus` gate the claim with a readable reason?

## Design intent

lat.md/compliance-trade#Specialty contracts and identity preservation: missing spec rejects rather than pays as malting.

## Source-verified evidence

- `maltingContractClaimStatus` (`specialty-contracts.ts:423-476`) returns `missingSpec`, `specsMet` and a specific reason for missing spec, Fusarium/DON, protein band, moisture and germination.
- Called at `markets-specialty.ts:1454-1468` from the persisted `lot.harvestReport`; `MALTING_SPEC_REQUIRED` responses include the reason, band and `enablingTool: get_specialty_terms` (`:1429-1452`, `:1480-1505`).
- In-spec additionally requires `lot.grade === 'malting'` and `cumulativeQuality >= 0.75` (`:1469-1479`).

## Verdict

WORKS — the gate is specific, readable and blocks cash.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
