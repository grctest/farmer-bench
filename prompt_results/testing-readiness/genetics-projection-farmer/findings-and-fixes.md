# Findings and fixes: genetics-projection farmer

Ranked by severity.

## GPF-1 (Medium, source-verified) — Pair inbreeding is ignored when candidates carry individual values

- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#selectMatings` (`322-326`), `BreedingCandidate.inbreedingPct` (`63`).
- **Why:** `sire.inbreedingPct ?? dam.inbreedingPct ?? input.inbreedingForPair?.(...) ?? inbreedingCoefficient(...)` short-circuits on the first defined value. Individual inbreeding is almost always present, so the pair-specific coefficient (the value that actually reflects the sire×dam relationship) is never computed. A closely-related pair can be scored with a low individual percentage and accepted under `maxInbreedingPct`.
- **Exact fix:** Resolve the pair first: `input.inbreedingForPair?.(sire.id, dam.id) ?? Math.max(sire.inbreedingPct ?? 0, dam.inbreedingPct ?? 0) ?? inbreedingCoefficient(...)`, and use the result for the `>= maxInbreedingPct` rejection.
- **Positive regression:** A sire and dam sharing a recent ancestor are rejected even when each has a low individual inbreeding percentage.
- **Negative regression:** An unrelated pair with a legitimate pair coefficient of 0 is still accepted.
- **Re-verified:** `src/farmbench/engine/livestock-genetics.ts:322-326` (resolution order) and `:63` (`inbreedingPct`), with `inbreedingForPair` supplied by the live tool at `src/farmbench/tools/livestock/registry-livestock-depth.ts:1000-1001` (source-verified).
- **Improved fix:** The proposed expression still ends in `Math.max(...) ?? inbreedingCoefficient(...)`, but `Math.max` always returns a number, so the ancestor coefficient would be dead. Use a conservative maximum instead: `const inbreeding = Math.max(input.inbreedingForPair?.(sire.id, dam.id) ?? 0, sire.inbreedingPct ?? 0, dam.inbreedingPct ?? 0, inbreedingCoefficient(sire.ancestors, dam.ancestors));` and compare that to `maxInbreedingPct`. Positive regression: a closely related pair is rejected even when the pair callback is absent and individual values are low. Negative regression: an unrelated pair with all-zero inputs is still accepted and the reported `inbreedingPct` is unchanged for pairs that already exceeded the ceiling.

## [INVALIDATED] GPF-2 (Low, source-verified) — Projected head is published without an advisory tag

Invalidated: `registry-livestock-depth.ts:970-972` publishes `replacementTargetForHerd` fields (`replacementRate`, `replacementTargetHead`, `replacementDue`), not `ReplacementPressureView.projectedHead`; `replacementPressureView` (`livestock-genetics.ts:648`) has no caller in `src/farmbench` (grep), so `projectedHead` is never published and the advisory tag has no publication path. The proposed fix targets the wrong consumer and is unnecessary as written.

- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#replacementPressureView` (`700-722`); `src/farmbench/tools/livestock/registry-livestock-depth.ts` genetics status (`970-972`).
- **Why:** `projectedHead` is a projection but is returned alongside real `replacementTargetHead` and `replacementRate` without the `advisoryOnly` marker that `cohortSurvivorProjection` uses (`calibrated-livestock.ts:183-190`). A reader could treat it as a settled head count.
- **Exact fix:** Add `advisoryOnly: true` (and a `basis` note) to `ReplacementPressureView`, and label it in the tool data.
- **Positive regression:** The status response carries the advisory tag.
- **Negative regression:** The numeric value is unchanged.

## Enhancement pass summary

- GPF-1 - Confirmed (Medium); fix improved (the proposed `Math.max(...) ?? ...` makes the ancestor coefficient unreachable).
- GPF-2 - Invalidated (Low): the cited tool lines publish `replacementTargetForHerd`, not `ReplacementPressureView`; the view has no caller.
- New findings: none.

Counts: confirmed 1, corrected 0, invalidated 1, new 0.
