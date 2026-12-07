# Findings and fixes: genetics-projection farmer

Ranked by severity.

## GPF-1 (Medium, source-verified) — Pair inbreeding is ignored when candidates carry individual values

- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#selectMatings` (`322-326`), `BreedingCandidate.inbreedingPct` (`63`).
- **Why:** `sire.inbreedingPct ?? dam.inbreedingPct ?? input.inbreedingForPair?.(...) ?? inbreedingCoefficient(...)` short-circuits on the first defined value. Individual inbreeding is almost always present, so the pair-specific coefficient (the value that actually reflects the sire×dam relationship) is never computed. A closely-related pair can be scored with a low individual percentage and accepted under `maxInbreedingPct`.
- **Exact fix:** Resolve the pair first: `input.inbreedingForPair?.(sire.id, dam.id) ?? Math.max(sire.inbreedingPct ?? 0, dam.inbreedingPct ?? 0) ?? inbreedingCoefficient(...)`, and use the result for the `>= maxInbreedingPct` rejection.
- **Positive regression:** A sire and dam sharing a recent ancestor are rejected even when each has a low individual inbreeding percentage.
- **Negative regression:** An unrelated pair with a legitimate pair coefficient of 0 is still accepted.

## GPF-2 (Low, source-verified) — Projected head is published without an advisory tag

- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#replacementPressureView` (`700-722`); `src/farmbench/tools/livestock/registry-livestock-depth.ts` genetics status (`970-972`).
- **Why:** `projectedHead` is a projection but is returned alongside real `replacementTargetHead` and `replacementRate` without the `advisoryOnly` marker that `cohortSurvivorProjection` uses (`calibrated-livestock.ts:183-190`). A reader could treat it as a settled head count.
- **Exact fix:** Add `advisoryOnly: true` (and a `basis` note) to `ReplacementPressureView`, and label it in the tool data.
- **Positive regression:** The status response carries the advisory tag.
- **Negative regression:** The numeric value is unchanged.
