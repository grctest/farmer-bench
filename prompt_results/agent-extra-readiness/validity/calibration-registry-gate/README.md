# Calibration registry gate audit

Lens: registry claims and band acceptance agree on release status, and one
path cannot publish while the other rejects the same season.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Claim inventory | [02-claim-inventory.md](02-claim-inventory.md) |
| 3 Registry report | [03-registry-report.md](03-registry-report.md) |
| 4 Band report | [04-band-report.md](04-band-report.md) |
| 5 Agreement check | [05-agreement-check.md](05-agreement-check.md) |
| 6 Skip probe | [06-skip-probe.md](06-skip-probe.md) |
| 7 Release attempt | [07-release-attempt.md](07-release-attempt.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The two verdicts are ANDed inside `buildCalibrationRelease`, so the *script*
cannot pass when either path rejects. They do not agree at the granularity the
docs imply: registry claims are never compared with the band report's
per-band verdict, and the registry verdict is not carried into the V8 evidence
that `farmbench publish` actually consumes.

## Sources read

`lat.md/engine-support.md#Rules and calibration`,
`lat.md/validity.md#Calibration and performance`; code:
`src/farmbench/engine/calibration-registry.ts`,
`src/farmbench/validity/calibration.ts`,
`scripts/calibration-report.ts#buildCalibrationRelease`.
