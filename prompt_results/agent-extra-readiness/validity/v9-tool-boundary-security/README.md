# V9 tool-boundary security audit

Audit of `prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md` against the current tree on 2026-12-30, with the fixed seed `1` and the public tool surface plus `scripts/validity-gates.ts`.

## Verdict

**Not ready — V9 exists and fails closed on its inputs, but the evidence it is fed is vacuous on every live release path.**

- The V9 gate (`src/farmbench/validity/gates.ts#evaluateSecurity`) itself is correct: it fails closed on a forbidden capability, an exposed secret, a false `declaredToolsOnly`, a missing verifier or a disagreeing verifier (`probe-07`).
- The **secret scan never runs on real secret values**. `secretExposureScan` only scans what the caller passes; every release path leaves `secrets: []`, and `scripts/release.ts` never passes `--secret`. A stub V9 record plus a public payload containing a real credential **still passes V9** (`probe-04`, `probe-05`, `probe-08`, `cli-stub-v9-*`).
- The **tool-boundary measurement is tautological**. Declared tools (`providerVisibleTools()`) and exposed tools (`exportToolSchemas()`) are two projections of the same registry call, so `declaredToolsOnly` is always `true` and an undeclared tool cannot be detected except in synthetic unit tests (`probe-02`, `probe-03`).
- **Seed disclosure is dead on the release path**. `assertSeedDisclosure`, `promptParityGate` and `buildSeedDisclosure` have no caller outside `evaluateDisclosureGate` (V12); no path emits V12 evidence, and even a hand-written V12 section fails because no production verifier sets `verifyProfileParity` while `evaluateDisclosure` defaults `requireProfileParity = true` (`probe-06`).
- The **end-to-end release never publishes**: `publishable` requires V12 (strict profile) and V13, and V13's executed coverage is false because the engine exploit probe `engine_financed_purchase` errors (`DUPLICATE_EQUIPMENT`); the performance suite also fails its provisional tick budget on this host. `--self-check` and `--collect` both exit 1 with `releasePublishable: false` while V9 reads `pass: true`.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `providerVisibleTools()` vs `exportToolSchemas()` | 534 vs 534, identical by construction | `runtime-probed` |
| `measureToolBoundary` on synthetic undeclared tool | detects `shell_exec`, fails | `runtime-probed` |
| `measureToolBoundary` on live lists | tautologically `true` | `runtime-probed` |
| `secretExposureScan` with a real value | finds `secret[0]:sha256:b26214f3fd98` | `runtime-probed` |
| `capabilityEnforcementReport({declaredToolsOnly:true})` with a leaked payload, default secrets | `pass: true` | `runtime-probed` |
| `validityReleaseReport` V9 stub + production verifiers | `pass: true` | `runtime-probed` |
| `farmbench validity --evidence stub.json --public-payload <leak>` | V9 `pass: true` | `runtime-probed` |
| same + `--secret <value>` | V9 `pass: false` | `runtime-probed` |
| `validity:gates --self-check` | exit 1, V9 `pass: true`, `releasePublishable: false` | `runtime-probed` |
| `validity:gates --collect` | exit 1, V9 `pass: true`, `publishable: false`, missing V1–V5, V8, V13 | `runtime-probed` |
| V12 with a disclosure section | `pass: false` (`profileParity=verifier missing`) | `runtime-probed` |
| `assertSeedDisclosure` / `promptParityGate` callers | only `evaluateDisclosureGate` (V12); no producer | `source-verified` |
| `assertFairnessSettings` / `assertCapabilitiesDenied` | zero callers anywhere | `source-verified` |

## Report contents

- [01-orientation.md](01-orientation.md) — what the docs promise and what the agent can observe about V9
- [02-declared-surface.md](02-declared-surface.md) — the declared and exposed tool lists
- [03-boundary-measurement.md](03-boundary-measurement.md) — `measureToolBoundary` and its live callers
- [04-secret-scan.md](04-secret-scan.md) — `secretExposureScan` and the empty-secret default
- [05-v9-record.md](05-v9-record.md) — `capabilityEnforcementReport` measured inputs vs bare boolean
- [06-seed-disclosure.md](06-seed-disclosure.md) — `assertSeedDisclosure` / `promptParityGate` / V12
- [07-gate-evaluation.md](07-gate-evaluation.md) — V9 fail-closed behaviour
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — stub V9, real leak, release decision
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor table and probe inventory
- `probes/` — fixed-seed probe scripts and captured outputs

## Method

- Read the non-test `lat.md` docs and `README.md` first, then traced every named helper to its live callers in `src/` and `scripts/`.
- Ran the fixed-seed (`--seed 1`) dispatcher and validity scripts: `probes/probe-01…08` plus `validity-gates-selfcheck` and `validity-gates-collect` (each ~18–20 minutes, dominated by the 20,000-example nightly sweep).
- Every finding cites either a file/symbol plus its caller chain, or a probe file under `probes/` with the observed result.
