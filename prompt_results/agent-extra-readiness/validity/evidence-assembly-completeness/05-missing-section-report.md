# 05 — Missing-section report

Does `missingEvidenceSections` return the specific gate ids that failed?

## Implementation (`source-verified`)

`src/farmbench/validity/evidence.ts#missingEvidenceSections` (line 442):

```ts
return validityReleaseReport(evidence, verifiers)
  .results.filter((result) => !result.pass)
  .map((result) => result.id);
```

It reports only *evaluated* gates that failed. Because `evaluateValidityGates` omits V10–V12 entirely when their sections are absent (`gates.ts:676-690`), an absent conditional gate never appears in `results` and can never appear in this report.

## Consumed by (`source-verified`)

- The only production caller is `scripts/validity-gates.ts:726`: `missing: missingEvidenceSections(evidence, production.verifiers)`.
- That value is written into the collection artifact and printed to stdout. It is **not** consulted by the exit-code decision (`return publishable ? 0 : 1`, line 735) or by any other branch. By itself it is advisory.
- The publication gate does not use it; it uses `validityEvidenceComplete` and `report.result`.

## Probes (`runtime-probed`)

1. Empty base collection:
   ```
   missing = ["V1","V2","V3","V4","V5","V8","V13"]
   ```
   V12 is absent but not listed; V10 is absent but not listed (V10 is added later by `evaluatePublicationGate`).
2. Near-complete bundle: every evaluated gate passes, but V12 is absent.
   ```
   PASSING V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11
   publishable = false
   MISSING_SECTIONS = []
   validityEvidenceComplete = false
   ```
   This is the exact failure mode: the bundle is incomplete, yet the gap report is empty.

## Consequence in the publication reason

`src/farmbench/validity/publish-gate.ts:198-217` builds `reason` as `!report.publishable ? "gates failed: " + failing ids.join(',')`. If the only gap is an absent V12, the failing list is empty and the operator gets `"gates failed: "` without naming the missing section. `missingEvidenceSections` has the same blind spot.

## Fix direction

- Include absent gate ids in the gap report by comparing `presentGateIds(evidence)` (or `missingMandatoryGateIds`) against the strict set, not by filtering evaluated results.
- Make the publication `reason` name absent strict-profile ids explicitly.
- Decide whether `missing` is a decision input or a report; today it is only a report.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: incomplete — it names failing gates but not missing conditional sections, and it does not drive any decision.
