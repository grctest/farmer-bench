# Publication gate audit (V1-V9 actually gate publication)

Lens: whether the V1-V9/V13 gate set is live, observable and correct on the path
that decides publication. Evidence labels used throughout:

- **source-verified** - traced in this checkout by reading the cited file/symbol.
- **committed-artifact** - read from a committed artifact (docs/reference, lat.md).
- **runtime-probed** - executed in this session.
- **historical** - from CHANGELOG / prior run prose, not re-proved here.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Evidence assembly | [02-evidence-assembly.md](02-evidence-assembly.md) |
| 3 Verifier wiring | [03-verifier-wiring.md](03-verifier-wiring.md) |
| 4 Gate evaluation | [04-gate-evaluation.md](04-gate-evaluation.md) |
| 5 Fail-closed probe | [05-fail-closed-probe.md](05-fail-closed-probe.md) |
| 6 Release report | [06-release-report.md](06-release-report.md) |
| 7 Publication attempt | [07-publication-attempt.md](07-publication-attempt.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The core release decision is verifier-backed and fails closed (V1/V3/V6/V7/V9/V13
without independent verifiers cannot pass). The seam is narrower than the brief
suspected: V5 and V4 are still self-attested sections, V11/V12 never reach the
`farmbench publish` decision, and the release workflow consumes a
`dist/validity-evidence-input.json` file that no committed script produces.

## Sources read

`lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/design-decisions.md`,
`lat.md/scripts-and-tooling.md`, `lat.md/scoring.md`, root `README.md`; code:
`src/farmbench/validity/gates.ts`, `publish-gate.ts`, `production-verifiers.ts`,
`evidence.ts`, `scripts/release.ts`, `scripts/validity-gates.ts`,
`src/farmbench/cli.ts`.
