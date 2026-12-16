# Stage 6 - Missing-section probe

## Probe

Drop one fairness evidence section (the whole `v1` key) from a complete bundle
and check whether publication fails closed. No live provider was invoked; the
probe is a source trace of the exact code path (source-verified).

## Trace

1. `normalizeEvidenceInput` maps a nested `v1` section to
   `committedSeedSetHash`/`models` only when present (evidence.ts:340-351).
2. `buildValidityEvidence` omits `v1` when either is absent (evidence.ts:120-133).
3. `evaluateValidityGates` renders V1 as `missing()`:
   `{pass: false, evidence: 'required evidence was not supplied'}`
   (gates.ts:502-515, 1072-1075).
4. `validityReleaseReport.publishable` is `results.every(pass)` (gates.ts:599-603).
5. `validityEvidenceComplete` also fails: `missingMandatoryGateIds` includes V1
   (gates.ts:465-469, evidence.ts:417-426).
6. `evaluatePublicationGate.allowed` is false (publish-gate.ts:77-81).

## Verdict

A missing section produces a failing gate, not a warning. Confirmed.

## Caveat

The same probe with a *present but empty* section behaves differently per gate:
V1 with `models: []` fails (`models.length > 0` is required), but V2 with
`outcomes: []` fails only because `outcomes.length > 0` is required
(gates.ts:845). V10 is special: `publish-gate.ts#evidenceFromInput` always
creates it with a default of 0, so it is never "missing" but usually failing.
