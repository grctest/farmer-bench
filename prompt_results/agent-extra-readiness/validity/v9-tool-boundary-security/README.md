# V9 tool-boundary security audit

Lens: the V9 evidence record is genuinely produced by tool-boundary and
seed-disclosure checks that can fail a release.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Declared surface | [02-declared-surface.md](02-declared-surface.md) |
| 3 Boundary measurement | [03-boundary-measurement.md](03-boundary-measurement.md) |
| 4 Secret scan | [04-secret-scan.md](04-secret-scan.md) |
| 5 V9 record | [05-v9-record.md](05-v9-record.md) |
| 6 Seed disclosure | [06-seed-disclosure.md](06-seed-disclosure.md) |
| 7 Gate evaluation | [07-gate-evaluation.md](07-gate-evaluation.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The tool-boundary half of V9 is real: `declaredToolsOnly` is measured from the
live registry vs exported schemas, and the gate recomputes it. The
secret-exposure half is vacuous on the release path because the release supplies
no secret values or public payloads; and seed-disclosure/prompt-parity helpers
feed only V12, which no release step ever produces evidence for.

## Sources read

`lat.md/validity.md#Independent verifiers`,
`lat.md/design-decisions.md#Gameability resistance`,
`lat.md/public-api.md#Tool envelopes`, `lat.md/validity-evidence.md#Capabilities
and disclosure`; code: `src/farmbench/validity/capabilities.ts`,
`src/farmbench/validity/disclosure.ts`, `src/farmbench/validity/gates.ts`
(`evaluateSecurity`), `src/farmbench/validity/production-verifiers.ts`,
`scripts/validity-gates.ts`, `scripts/release.ts`.
