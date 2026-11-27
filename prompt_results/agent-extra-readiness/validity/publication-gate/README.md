# Audit index — publication-gate farmer (validity/01)

**Verdict: PASS-WITH-GAPS.** The suspected "report evaluates with no verifiers" seam is **false**: `validityReleaseReport` forwards verifiers, V1/V3 fail closed on missing or null results, and the CLI refuses `publish` when the gate blocks. Gaps: no agent-facing publish tool, and V1–V5/V8 evidence is hand-supplied rather than assembled from a seed-1 season.

**Lens.** Whether V1–V9 validity gates actually gate publication — not general profitability.

**Method.** Non-test `lat.md` docs + root `README.md` read first. Source chains traced; runtime probes executed with Node 26 (`/tmp/opencode/fb-probe-validity.mjs`). `bun` absent: no `bun run farmbench …` season probe; no such probe is claimed.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Pass — gate ids and verifier requirements documented |
| 2. Evidence assembly | [02-evidence-assembly.md](02-evidence-assembly.md) | Fail — hand-supplied for V1–V5/V8 |
| 3. Verifier wiring | [03-verifier-wiring.md](03-verifier-wiring.md) | Pass — real verifiers constructed |
| 4. Gate evaluation | [04-gate-evaluation.md](04-gate-evaluation.md) | Pass — all ids iterated |
| 5. Fail-closed probe | [05-fail-closed-probe.md](05-fail-closed-probe.md) | Pass — null/missing verifier blocks |
| 6. Release report | [06-release-report.md](06-release-report.md) | Pass — `every(gate.pass)` |
| 7. Publication attempt | [07-publication-attempt.md](07-publication-attempt.md) | Partial — CLI-only, no tool |
| 8. Evidence/settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Partial |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings |

## Key anchors

`lat.md/validity.md#Publication gates` / `#Independent verifiers`, `lat.md/validity-evidence.md#Baselines` / `#Automated evidence assembly`; `src/farmbench/validity/gates.ts:17` `ValidityGateId`, `:188` `evaluateValidityGates`, `:250` `validityReleaseReport`, `:93` `ValidityVerifiers`; `src/farmbench/validity/publish-gate.ts:26` `evaluatePublicationGate`; `src/farmbench/cli.ts:213` publish route.
