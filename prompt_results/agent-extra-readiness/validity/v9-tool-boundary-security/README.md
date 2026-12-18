# V9 tool-boundary security audit

Prompt: `prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md`
Repo: `/workspace/farmer-bench` · Audited: 2026-12-17 · Mode: read-only static audit

## Verdict in one paragraph

V9 is wired into the gate set and fails closed when its evidence or verifier is
*mising*, but on every live release path its two supposed measurements are
vacuous: the declared-vs-exposed tool comparison feeds the same list through two
projections of the same registry, and the secret-exposure scan is called with an
empty secret list and an empty payload list. A stub `SecurityGateEvidence`
record `{ declaredToolsOnly: true, forbiddenCapabilities: [], exposedSecrets: [] }`
therefore passes V9 even when a real credential sits in a public payload, as
long as that credential was not separately passed on the command line. Seed
disclosure is worse: it lives only in the conditional V12, which no release step
produces, and the helpers that could prove it have no production caller. The
V9 gate is real in shape and cosmetic in practice.

## Deliverables

| Doc | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation: docs, persona, what V9 must prove |
| [02-declared-surface.md](02-declared-surface.md) | Declared surface: `providerVisibleTools()` and `exportToolSchemas()` |
| [03-boundary-measurement.md](03-boundary-measurement.md) | Boundary measurement: `measureToolBoundary` and its live callers |
| [04-secret-scan.md](04-secret-scan.md) | Secret scan: `secretExposureScan` and release wiring |
| [05-v9-record.md](05-v9-record.md) | V9 record: `capabilityEnforcementReport` |
| [06-seed-disclosure.md](06-seed-disclosure.md) | Seed disclosure: `assertSeedDisclosure`, `promptParityGate`, V12 |
| [07-gate-evaluation.md](07-gate-evaluation.md) | Gate evaluation: `ValidityGateId` and `evaluateSecurity` |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Evidence and settlement: self-check, collect, publish, release |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |

## Findings at a glance

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 5 |
| Medium | 7 |
| Low | 5 |

Ids: H-1…H-5, M-1…M-7, L-1…L-5 (see findings-and-fixes.md).

## Method and limits

- Per operator constraints, no tests, benchmark suites or season simulations
  were run. Every finding is a file/symbol-level claim with a traced live-caller
  chain, as the prompt permits in place of a fixed-seed probe.
- The reading scope followed the prompt: every non-test `lat.md` doc plus the
  root `README.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or
  `lat.md/.cache/**` content was used.
- The commands the prompt would have run were not executed:
  `bun run validity:gates -- --self-check`,
  `bun run validity:gates -- --collect`,
  and the stub-secret probe. Their static equivalents are traced in
  [08-evidence-and-settlement.md](08-evidence-and-settlement.md).
- The 365-day season lens is covered where it matters: V9 is a static release
  property with no season-length execution, and the farmer agent has no tool
  that exposes it (see 01-orientation.md and 07-gate-evaluation.md).
