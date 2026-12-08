# V9 tool-boundary security audit

Narrow systems lens: is the V9 evidence record genuinely produced by
tool-boundary and seed-disclosure checks that can fail a release?

- Entity: FarmBench validity subsystem (`src/farmbench/validity`), V9 gate.
- Prompt: `prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario
  "standard diversified farm", horizon 365 days. Runtime **not re-probed**
  (no bash, no model provider, no dispatcher probe authorized).

## Overall verdict

**Partially functional -> Partially functional** (unchanged; all three original findings re-confirmed, one Low added).

> **Enhancement pass:** 3 original findings re-verified: 3 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Low). The measured boundary and V9 verifier chain still hold; the secret scan is still unfed on the release path and V12 is still non-mandatory.

The tool-boundary measurement is now live and
fail-closed: `capabilityEnforcementReport` derives `declaredToolsOnly` from
`measureToolBoundary` over the real registry and ignores any supplied boolean,
V9 requires an independent verifier, and the release path supplies one via
`createProductionVerifiers`. Seed disclosure and prompt parity are implemented
and evaluate correctly, but they are only reached when a caller supplies
`disclosure` evidence, and the default release profile does not require V12.
The secret scan is real but is fed no secrets on the default release path, so
it can never observe a leak there.

Technical result: boundary + verifier chain is sound; secret-scan and
disclosure enforcement are weak at the release boundary.

Economic result: not applicable to a single season's profitability (this is a
release-integrity lens, not a farm P&L lens).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Fully functional |
| 2 Declared surface | [stage-02-declared-surface.md](stage-02-declared-surface.md) | Fully functional |
| 3 Boundary measurement | [stage-03-boundary-measurement.md](stage-03-boundary-measurement.md) | Fully functional |
| 4 Secret scan | [stage-04-secret-scan.md](stage-04-secret-scan.md) | Partially functional |
| 5 V9 record | [stage-05-v9-record.md](stage-05-v9-record.md) | Fully functional |
| 6 Seed disclosure | [stage-06-seed-disclosure.md](stage-06-seed-disclosure.md) | Partially functional |
| 7 Gate evaluation | [stage-07-gate-evaluation.md](stage-07-gate-evaluation.md) | Fully functional |
| 8 Evidence and settlement | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
