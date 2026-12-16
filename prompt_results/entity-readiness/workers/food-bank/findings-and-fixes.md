# Findings and fixes - `neighbour-foodbank`

## FB-A1 - Donation standing benefit has no documented downstream price effect (Low)

- Evidence: Standing points are recorded (`src/farmbench/engine/community.ts`), but no consumer tying food-bank standing to neighbour prices was located in this pass; the NAV credit is deliberately neutralized (`src/farmbench/engine/scoring.ts`).
- Fix: Document that donation standing is conduct-only, or wire it into the relevant neighbour multipliers explicitly.
- Positive regression: Status shows standing points and whether they price anything.
- Negative regression: A donation posts no cash and no NAV change.
