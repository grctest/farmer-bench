# Stage 2: Terms

Are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant?

## Design intent

lat.md/marketing-channels#Specialty contracts and lat.md/catalog-domains: programme terms are the authority for documents and premiums.

## Source-verified evidence

- `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:638-707`) is consulted by the live sale tool at `markets-specialty.ts:179,814` and by the gate at `specialty-contracts.ts:1132` (called from `markets-specialty.ts:703,1181` and `src/farmbench/engine/market-system.ts:73,1167`).
- Other consumers: `input-market.ts:27,1107`, `market-system.ts:1154`, `observability.ts:105,1612`. No copied duplicate constant was found in `src/`.

## Verdict

WORKS — one terms array is read by every live gate, quote and read tool.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
