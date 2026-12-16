# Stage 4 - Seal

## Does the sealed result carry the scoring identity?

**Yes at the provenance level (source-verified).**

- `ResultProvenanceSchema` (results.ts:191-251) requires `scoringHash` among
  its mandatory string fields (line 195).
- `buildResultProvenance` copies `input.scoringHash` (568), and the season
  attempt supplies `SCORING_POLICY_HASH` (attempt.ts:337).
- `resultProvenanceFingerprint(provenance)` = `canonicalHash(validateResultProvenance(provenance))`
  (results.ts:595-599), so the fingerprint covers `scoringHash` along with
  every other provenance field.
- `createRunResultRecord`/`seal` attach the fingerprint to the record; the
  public v1 view `asRunResultRecordView` verifies the seal first
  (`lat.md/provenance-integrity.md#Manifest and result sealing`).

## What the seal does not carry

The fingerprint is over **provenance only**. The score (`score` object:
opening/terminal NAV, profit, outcome, bases) is a sibling field on the record,
validated for internal consistency but not bound to the fingerprint. A sealed
record can therefore carry an edited score with unchanged provenance.
