# Audit index — calibration-registry-gate farmer (validity/05)

**Verdict: PARTIAL.** `buildCalibrationRelease` ANDs the registry-claims gate and the band-acceptance gate, so by default neither path can publish while the other blocks. However `calibrationReleaseGate` honours a blanket `--accept-provisional` override that returns `ok:true` even for a fully blocked report, and `CalibrationClaim` is never validated against the band verdict — so the two paths can disagree and the weaker one can win.

**Lens.** Whether registry claims and band acceptance agree on release status — not general profitability.

**Method.** Non-test `lat.md` docs + `README.md` read first; source chains traced. Runtime probes via Node 26 (`/tmp/opencode/fb-probe-calibration.mjs`, raw output in sibling folder `../calibration-waiver-scope/evidence/probe-log.md`). `bun` absent — no `bun run calibration:report` claimed.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Pass — both paths documented |
| 2. Claim inventory | [02-claim-inventory.md](02-claim-inventory.md) | Pass — claims collected |
| 3. Registry report | [03-registry-report.md](03-registry-report.md) | Fail — override can publish blocked report |
| 4. Band report | [04-band-report.md](04-band-report.md) | Pass — independent verdict |
| 5. Agreement check | [05-agreement-check.md](05-agreement-check.md) | Partial — ANDed but not cross-validated |
| 6. Skip probe | [06-skip-probe.md](06-skip-probe.md) | Fail — override skips registry blockers |
| 7. Release attempt | [07-release-attempt.md](07-release-attempt.md) | Partial — dry-run CLI only |
| 8. Evidence/settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Partial |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings |

## Key anchors

`lat.md/engine-support.md#Rules and calibration`, `lat.md/validity.md#Calibration and performance`; `src/farmbench/engine/calibration-registry.ts:16` `CalibrationClaim`, `:174` `buildCalibrationReport`, `:225` `calibrationReleaseGate`; `scripts/calibration-report.ts:1065` `buildCalibrationRelease`.
