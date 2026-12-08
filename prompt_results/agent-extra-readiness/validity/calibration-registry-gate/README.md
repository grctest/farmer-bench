# Calibration registry gate audit

**Lens:** registry claims and band acceptance agree on release status.
**Entity:** FarmBench calibration release gate (`scripts/calibration-report.ts#buildCalibrationRelease`).
**Verdict:** Partially functional.
**Technical result:** Both release paths exist and are live in the release workflow, and the combined gate is fail-closed by conjunction. The registry path and the band-acceptance path are independent inputs that are never joined per band; the report field named `publishable` can be true while the combined release is blocked; empty inputs fail open at helper level; and `acceptProvisional` never applies to a `provisional` report.
**Economic result:** No NAV/score effect. Calibration only guards modeled economics; it does not change the 365-day farm result.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Docs expose both paths; agent surface does not |
| 2 Claim inventory | [stage-2-claim-inventory.md](./stage-2-claim-inventory.md) | Live: catalog provenance + source register |
| 3 Registry report | [stage-3-registry-report.md](./stage-3-registry-report.md) | Live; empty claims pass |
| 4 Band report | [stage-4-band-report.md](./stage-4-band-report.md) | Live; empty bands pass |
| 5 Agreement check | [stage-5-agreement-check.md](./stage-5-agreement-check.md) | Conjunction only; no per-band agreement |
| 6 Skip probe | [stage-6-skip-probe.md](./stage-6-skip-probe.md) | Helper-level fail-open |
| 7 Release attempt | [stage-7-release-attempt.md](./stage-7-release-attempt.md) | Fail-closed in practice |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Release step wired; runtime not re-probed |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (audit brief). The committed baseline artifact is pinned at seed 1. Runtime not re-probed.

## Enhancement pass

Original verdict -> enhanced verdict: Partially functional -> Partially functional.
Re-verified every finding against current source: 6 confirmed, 1 corrected (CAL-03 scope), 0 invalidated, 1 new (NEW-01, Medium), 0 superseded. No dispatcher probe was authorized; runtime not re-probed.
