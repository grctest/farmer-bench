# Stage 3 — Wool price

**Question:** trace `WOOL_CENTS_PER_LB`; is the rate actually applied to a
settled payment?

## What the source shows

- `src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB` is 113, beside
  `WOOL_KG_PER_HEAD` (3.5) and `KG_PER_LB`.
- Live callers:
  - `#shearWool` in `animal-enterprises.ts` (line ~284): `priceCentsPerLb:
    WOOL_CENTS_PER_LB * gradeMultiplier(grade)` when creating the wool lot from a
    clip;
  - `src/farmbench/tools/registry/animal-care.ts` (line ~636): the wool sale
    prices `WOOL_CENTS_PER_LB * gradeMultiplier(woolGrade)`.
- `src/farmbench/engine/livestock-husbandry.ts` documents that the shear path
  uses the same rate, so the two wool writers cannot disagree.
- The yearly clip gate (`woolLastShearYearIndex`) prevents double credit, and
  the lot settles through the animal-care sale handler.

## Verdict

**Works.** The rate is a live settlement input, grade-scaled, with a single clip
gate. No gap.

## Evidence

Source-verified: `engine/animal-enterprises.ts#WOOL_CENTS_PER_LB`, `#shearWool`;
`tools/registry/animal-care.ts`.
