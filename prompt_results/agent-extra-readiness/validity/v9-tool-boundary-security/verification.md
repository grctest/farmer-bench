# Verification

## What verified

- V9 exists, is mandatory, and fails closed without a verifier
  (`gates.ts:279,287-298,930-953`).
- `capabilityEnforcementReport` derives `declaredToolsOnly` from
  `measureToolBoundary` and ignores a supplied boolean (`capabilities.ts:328-343`).
- `measureToolBoundary` computes sorted `undeclared`/`missing` sets
  (`capabilities.ts:283-296`).
- The release path builds a production verifier whose `verifySecurity`
  recomputes the boundary (`production-verifiers.ts:82-89,108`).
- `productionVerifiersSatisfied` requires `security.pass === true` for V9
  (`production-verifiers.ts:187-189`).
- `evaluatePublicationGate` requires both the gate report and verifiers
  (`publish-gate.ts:66-80`).
- `promptParityGate`/`assertSeedDisclosure` are wired only through V12
  (`disclosure.ts:177-201`, `gates.ts:611-651`).

## What did not verify (not re-probed)

- Actual runtime behavior of `scripts/validity-gates.ts --self-check` /
  `--collect` (no bash, no model provider, no dispatcher probe authorized).
- Whether a real credential is currently present in any public artifact.
- Tool-registry contents at runtime (read-only source inspection only).

## rg queries used

- `capabilityEnforcementReport|measureToolBoundary|secretExposureScan|promptParityGate|assertSeedDisclosure|evaluateDisclosureGate`
  over `*.ts` in the repo.
- `requiresRerunForRuleChange|assertReplacementOnlyForHarnessError|detectAdapterDrift|replaceHarnessFailedAttempt|calibrationAcceptanceGate|comparePerformanceProfile|checkBudget`
  over `*.ts` in the repo.

## Evidence summary

| Symbol | Callers found | Production caller? |
| --- | --- | --- |
| `capabilityEnforcementReport` | `production-verifiers.ts`, `evidence.ts`, `publish-gate.ts`, `aggregatePreflightChecks` | Yes |
| `measureToolBoundary` | inside `capabilityEnforcementReport`, `aggregatePreflightChecks` | Yes |
| `secretExposureScan` | inside `capabilityEnforcementReport` | Yes, but no secrets provided on release |
| `promptParityGate` | `evaluateDisclosureGate`, tests | Only via optional V12 |
| `assertSeedDisclosure` | `evaluateDisclosureGate`, tests | Only via optional V12 |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed.
