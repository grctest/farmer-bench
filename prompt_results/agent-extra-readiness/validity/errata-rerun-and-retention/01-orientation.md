# Stage 1 - Orientation

## What the docs promise

- `lat.md/validity-evidence.md#Errata and retention`: `ERRATA_REGISTER` holds
  `ERR-0001` (E3 reporting correction); `ERRATA_VERSION_POLICY` defines
  E1-E4, sets `overwriteHistoricalEvidence: false` and
  `requiresRerunForRuleChange: true`; "a rule change forces a rerun and
  replacement-only retention bounds published evidence".
- `lat.md/validity-evidence.md#Archive and drift comparison`:
  `detectAdapterDrift` compares six dimensions and sets `requiresNewEntry` to
  force a separate leaderboard row.
- `lat.md/scoring.md#Rankability and validity gates`: only `harness_error`
  needs a same-seed replacement.

## What the agent sees

- Erratta: nothing in-game. The register is a code constant surfaced only as
  `errataGateEvidence` on the V9 record (advisory).
- Retention: `writeSeasonReport(path, report, release?, {attempts})` validates
  replacement chains; `assertSeasonCloseable` requires a same-seed replacement
  for harness errors.
- Drift: the season leaderboard throws on adapter drift within a model group.

## No-overwrite and rerun policies

`overwriteHistoricalRecords: true` (preserve) and
`overwriteHistoricalEvidence: false` in `ERRATA_VERSION_POLICY`
(errata.ts:32-42); `requiresRerunForRuleChange: true` in the same object.
