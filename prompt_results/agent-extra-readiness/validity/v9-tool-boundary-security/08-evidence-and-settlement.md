# 08 Evidence and settlement

## Scope

Does a stub V9 record get rejected and a real boundary breach block release, or is V9 cosmetic?

## Observed: the release scripts

### `bun run validity:gates -- --self-check` (seed-independent, `probes/validity-gates-selfcheck.out`)

- wall time 20m09s (dominated by the 20,000-example nightly sweep); exit `1`.
- `capabilities`: `{ declaredToolsOnly: true, forbiddenCapabilities: [], exposedSecrets: [], pass: true }`.
- V9 result: `pass: true`, `declaredToolsOnly=true; forbidden=none; secrets=none; verified=true (verifier present)`.
- Other gates: V6, V7, V9, V11 pass; V1–V5, V8, V13 fail; `harnessPass: false` (performance `tick: 3695ms > 50ms`); `releasePublishable: false`.
- Because the run supplies no `--secret`/`--public-payload`, V9's pass is sourced from an empty secret scan and a tautological boundary.

### `bun run validity:gates -- --collect` (`probes/validity-gates-collect.out`)

- wall time 18m06s; exit `1`.
- `evidence.v9`: `declaredToolsOnly: true`, `forbiddenCapabilities: []`, `exposedSecrets: []`, `pass: true`.
- V9 result: `pass: true`; `verifierResults.security.pass: true`.
- `publishable: false`, `verifiersSatisfied: false`; missing gate ids `V1, V2, V3, V4, V5, V8, V13`.
- V13 is failing on executed coverage: `engineExploitsComplete: false`, caused by the engine probe `engine_financed_purchase` failing with `unexpected buy result: DUPLICATE_EQUIPMENT` (`confirmedScoreBreaking: 1`, `passed 3/4`). So the release is blocked independently of V9 — no V9 pass could make it publishable.

### Stub V9 + real secret (the prompt's question)

`probes/cli-stub-v9-plain.out`, `probes/cli-stub-v9-payload-no-secret.out`, `probes/cli-stub-v9-payload-with-secret.out`, plus `probes/probe-08-evidence-and-settlement.seed1.*`:

| Invocation | V9 | note |
|---|---|---|
| `farmbench validity --evidence stub-v9-evidence.json` | `pass: true` | bare `declaredToolsOnly: true` accepted; other gates missing so `allowed: false` |
| `… --public-payload '{"key":"sk-probe-…"}'` (no `--secret`) | `pass: true` | secret present in a public payload, scan never runs |
| `… --public-payload … --secret 'sk-probe-…'` | `pass: false` | `verified=false` because the verifier re-scan finds it |
| `validityReleaseReport(stub, productionVerifiers)` | `pass: true` | produced report says `secrets=none` |

So: **a stub V9 record with a real secret in a public payload passes** on every path that does not explicitly pass `--secret`. The only mechanism that can reject it is an operator remembering to pass the credential value on the command line, which `scripts/release.ts#RELEASE_COMMANDS` never does.

## A real boundary breach cannot be simulated through the public surface

The public tool surface does not let an agent add or expose a tool (`probe-01` found no such tool; `probe-02` shows the registry is static at module load). The only way to inject an undeclared tool is a code change, which `measureLiveToolBoundary()` still reports as clean because it derives both lists from the same call.

## Settlement effect

- V9's verdict is recorded in `ValidityReleaseReport.results` and in `verifierResults.security`, but `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts`, `allowed` at ~line 196) also ANDs `report.publishable`, `verifiersSatisfied`, `evidenceComplete`, strict profile, catalog provenance, operator evidence, rerun and baseline.
- Because `publishable` requires all 13 gates and V12 is unsatisfiable on the production verifier while V13 fails on the engine exploit probe, publication is refused before any V9-driven outcome can matter.
- The one seed-disclosure side effect (`writeLeaderboardStrict` → `assertPublicArtifactDisclosesNoSeed`) sits behind `release.publishable` in `src/farmbench/season/cli.ts` and therefore never runs in the current tree.

## Works

- V9 is wired into `evaluateValidityGates` and `validityReleaseReport`, and it is included in both `--self-check` and `--collect`.
- A supplied real secret with `--secret` does flip V9 to `false`.
- A missing/deviating verifier fails closed.

## Broken or missing for an AI agent

1. V9's pass is cosmetic on the release path: no secrets are scanned, the boundary is a tautology, and the release is blocked for unrelated reasons so no one notices.
2. The operator never receives a "no secrets configured" warning: the evidence reads `secrets=none`.
3. The only seed-disclosure guard at season close is gated behind a verdict that cannot be true.
4. A full-year seed-1 dispatcher season cannot be published at all; an agent's year of work ends in a red validity report even before V9 is considered.

## Fix

- Wire secret values and published artifacts into `scripts/release.ts#RELEASE_COMMANDS` (both `validity-gates --collect` and `farmbench publish`), and fail V9 closed when the scan input is empty (`04-secret-scan.md`).
- Replace the tautological boundary with a manifest comparison (`03-boundary-measurement.md`).
- Make V12 satisfiable (add `verifyProfileParity` and a disclosure producer in `production-verifiers.ts` / `validity-gates.ts`) and fix the `engine_financed_purchase` probe (`DUPLICATE_EQUIPMENT`) so V13 executes cleanly; otherwise the release loop can never close.
- Move the `writeLeaderboardStrict` seed check out from behind `publishable` (or compute `publishable` without V12 until the producer exists) so the live seed guard actually runs.

