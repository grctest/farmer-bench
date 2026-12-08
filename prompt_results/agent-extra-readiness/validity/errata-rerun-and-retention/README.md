# Errata-rerun-and-retention audit

Narrow systems lens: does a rule change force a rerun, and do replacement-only
retention bounds hold, on the real publication path?

- Entity: FarmBench errata / retention / drift helpers.
- Prompt: `prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md`
- Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
  Runtime **not re-probed**.

## Overall verdict

**Partially functional.** Rule-change rerun forcing is live in the release
path: `scripts/release.ts#evaluateRuleChangeRerun` calls
`requiresRerunForRuleChange` and blocks release as `rule-change-rerun`
(`scripts/release.ts:78-115,218-288`). Replacement-only retention and adapter
drift are correct helpers with **no production caller**: `retention.ts` is
reached only from tests, and `detectAdapterDrift` only through an optional
`adapter` argument that `gates.evaluateDisclosure` never supplies.

Technical result: rerun policy is enforced; retention and drift are advisory
helpers.

Economic result: not applicable.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Fully functional |
| 2 Drift detection | [stage-02-drift-detection.md](stage-02-drift-detection.md) | Partially functional |
| 3 Rule-change rerun | [stage-03-rule-change-rerun.md](stage-03-rule-change-rerun.md) | Fully functional |
| 4 Retention probe | [stage-04-retention-probe.md](stage-04-retention-probe.md) | Not functional |
| 5 Harness replacement | [stage-05-harness-replacement.md](stage-05-harness-replacement.md) | Partially functional |
| 6 Report wiring | [stage-06-report-wiring.md](stage-06-report-wiring.md) | Not functional |
| 7 Publication wiring | [stage-07-publication-wiring.md](stage-07-publication-wiring.md) | Partially functional |
| 8 Evidence and settlement | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)

## Enhancement pass

Original verdict -> enhanced verdict: Partially functional -> Partially functional.
Re-verified against current source: 4 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Medium), 0 superseded. Stage 4's same-seed row was corrected: the retention chain compares season ids, not seeds. No dispatcher probe was authorized; runtime not re-probed.
