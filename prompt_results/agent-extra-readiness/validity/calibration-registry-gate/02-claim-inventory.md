# Stage 2 - Claim inventory

## Are registry claims actually collected from a fixed-seed run?

**Partially (source-verified).**

- `collectCalibrationClaims(root)` (scripts/calibration-report.ts:312) walks
  catalog data and builds `CalibrationClaim` rows (`id`, `source`,
  `confidence`, optional unit/rationale/edition/url/applicableRange/testId/
  band/measuredDeviationPct/reviewer).
- `collectSourceRegisterClaims()` (calibration-report.ts:396) adds the source
  register rows.
- These are **catalog** claims, not observations from a `--seed 1` season. The
  measured side of the registry path is absent unless a claim already carries
  `band` and `measuredDeviationPct` (calibration-registry.ts:142-153).

## Consequence

`buildCalibrationReport` can only emit `out-of-band` blockers when claims are
pre-joined with measurements. The separate band path is where measurement
actually happens. The two paths therefore describe the same constants from
different evidence: registry = declared metadata, bands = observed values.
