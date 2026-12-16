# Stage 7 - Publication attempt

## Surface

There is no agent tool that publishes a catalog; publication of a run consumes
`catalogHash` in provenance (`farmbench publish` via `evaluatePublicationGate`,
`src/farmbench/cli.ts:275-306`).

## Attempt

Publish a run whose catalog contains the untagged constant from stage 6.

## Result (source-verified)

- The V1-V9 gates do not inspect catalog provenance coverage. The optional
  `architecture`, `authority`, `portableSeals` and `operatorEvidenceIntegrity`
  sections are advisory (`lat.md/validity.md#Authority evidence`,
  `lat.md/validity-evidence.md#Additive blocker and operator-integrity
  evidence`).
- `writeSeasonReport` does compare `report.catalogProvenance` with
  `hashCatalogProvenance()` (reports.ts:624-628) - but that only proves the
  report was built from the same registers as the current code, not that
  coverage is complete.
- The calibration report is where incomplete coverage becomes a nonzero exit
  (`buildCalibrationRelease.ok`), and it is a release command, not part of
  `farmbench publish`.

## Verdict

A run with an untagged constant can be published through the public tool
surface. It cannot pass the full release workflow if the constant is in a
required/low-confidence list, because the calibration step fails.

## Rejection path that does work

If the injected constant breaks a catalog cross-reference or the required
coverage list, `buildCatalogBundle` throws before any run exists - that is the
genuinely fail-closed part.
