# Evidence-assembly-completeness audit

Narrow systems lens: is an evidence bundle complete only when every section is
present, and do release paths honor that completeness?

- Entity: FarmBench validity evidence assembly.
- Prompt: `prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md`
- Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
  Runtime **not re-probed**.

## Overall verdict

**Partially functional.** Completeness is real and enforced at the publication
step: `evaluatePublicationGate` sets `allowed` only when
`validityEvidenceComplete` holds (`src/farmbench/validity/publish-gate.ts:68-80`),
and `validityEvidenceComplete` requires a publishable report plus every
mandatory gate section (`src/farmbench/validity/evidence.ts:374-383`). The
collection step, however, decides its exit code from the composite
`publishable` (`report.publishable`, verifiers satisfied, performance parity)
and never consults `missingEvidenceSections`, and `--base` can inject an
externally supplied `v9` that suppresses the live boundary measurement
(`src/farmbench/validity/evidence.ts:453-460`).

Technical result: the publish gate is sound; the `--collect` step and `--base`
merge are weaker than the docs imply.

Economic result: not applicable.

Enhancement pass: verdict `Partially functional -> Partially functional`
(unchanged). Counts: 2 confirmed, 1 corrected, 0 invalidated, 2 new
(NEW-01 `--base` cannot supply V11/V12/V13; NEW-02 base V6 silently discarded).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Fully functional |
| 2 Assemble | [stage-02-assemble.md](stage-02-assemble.md) | Fully functional |
| 3 Automated collection | [stage-03-automated-collection.md](stage-03-automated-collection.md) | Partially functional |
| 4 Completeness check | [stage-04-completeness-check.md](stage-04-completeness-check.md) | Fully functional |
| 5 Missing-section report | [stage-05-missing-section-report.md](stage-05-missing-section-report.md) | Partially functional |
| 6 Partial probe | [stage-06-partial-probe.md](stage-06-partial-probe.md) | Partially functional |
| 7 Release wiring | [stage-07-release-wiring.md](stage-07-release-wiring.md) | Fully functional |
| 8 Evidence and settlement | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
