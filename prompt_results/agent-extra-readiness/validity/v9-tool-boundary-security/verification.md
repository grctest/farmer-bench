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

## Enhancement pass

Re-read all eleven documents in this report directory and re-derived each material claim against current source. No runtime was available or authorized.

- Re-verified: `src/farmbench/validity/capabilities.ts:131-143`, `:215-268`, `:283-296`, `:305-354`; `src/farmbench/validity/gates.ts:279`, `:287-315`, `:515-552`, `:611-651`, `:930-953`; `src/farmbench/validity/production-verifiers.ts:82-90`, `:108`, `:175-247`; `src/farmbench/validity/disclosure.ts:78-100`, `:140-201`; `src/farmbench/validity/evidence.ts:439-461`; `src/farmbench/validity/publish-gate.ts:47-127`; `scripts/validity-gates.ts:325-410`, `:494-515`, `:553-567`; `scripts/release.ts:118-190`.
- Could not re-verify: live `--self-check`/`--collect` output, whether a real credential sits in any published artifact, and runtime tool-registry contents.
- Queries used: `capabilityEnforcementReport|measureToolBoundary|secretExposureScan|promptParityGate|assertSeedDisclosure|evaluateDisclosureGate` repo-wide; `aggregatePreflightChecks` repo-wide; `function productionInputFromArgs|--secret|--public-payload` in `scripts/validity-gates.ts`.
- Evidence classes: 4 source-verified dispositions (3 confirmed + NEW-01); 0 corrected; 0 invalidated; 0 runtime-probed; 0 historical.
