# Evidence assembly completeness audit

Lens: an evidence bundle is complete only when every section is present and
release paths honor that completeness.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Assemble | [02-assemble.md](02-assemble.md) |
| 3 Automated collection | [03-automated-collection.md](03-automated-collection.md) |
| 4 Completeness check | [04-completeness-check.md](04-completeness-check.md) |
| 5 Missing-section report | [05-missing-section-report.md](05-missing-section-report.md) |
| 6 Partial probe | [06-partial-probe.md](06-partial-probe.md) |
| 7 Release wiring | [07-release-wiring.md](07-release-wiring.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

`buildValidityEvidence` genuinely omits absent sections, and
`validityEvidenceComplete` requires all ten mandatory gate ids to be present
and passing. The two release entry points disagree: `farmbench publish` calls
`validityEvidenceComplete`, while `validity:gates --collect` uses only
`report.publishable`, which omits conditional V10-V12 when unsupplied.
`--strict` is unreachable from the CLI, and `--base` sections do substitute for
live V6/V7/V9/V13 collection (though V7 is re-verified).

## Sources read

`lat.md/validity-evidence.md#Automated evidence assembly`,
`lat.md/validity.md#Publication gates`,
`lat.md/validity-evidence.md#Baselines`; code:
`src/farmbench/validity/evidence.ts`, `src/farmbench/validity/gates.ts`,
`src/farmbench/validity/publish-gate.ts`, `scripts/validity-gates.ts`,
`scripts/release.ts`.
