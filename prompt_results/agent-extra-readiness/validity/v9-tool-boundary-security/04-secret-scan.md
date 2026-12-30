# 04 Secret scan

## Scope

Does `secretExposureScan` find a real credential value in a public payload?

## The scanner works when it is given values

`src/farmbench/validity/capabilities.ts#secretExposureScan(payloads, secrets)` serialises the payloads, checks each supplied secret as a substring, and reports only `secret[index]:sha256:<12 hex>` — never the credential itself.

`probes/probe-04-secret-scan.seed1.ts`:

| Call | Result |
|---|---|
| `secretExposureScan([{key: 'sk-probe-v9-canary-9f3a1c7e'}], ['sk-probe-…'])` | `["secret[0]:sha256:b26214f3fd98"]` |
| same payload, `secrets: []` | `[]` |
| `capabilityEnforcementReport({declaredToolsOnly: true, publicPayloads: [leaky]})` | `exposedSecrets: []`, `pass: true` |
| same + `secrets: [realSecret]` | `exposedSecrets: ['secret[0]:sha256:b26214f3fd98']`, `pass: false` |
| payload containing only the *name* `OPENROUTER_API_KEY` | `[]`, `pass: true` (intended: names are not secrets) |

## The default makes it vacuous

`capabilityEnforcementReport` calls:

```ts
const exposedSecrets = secretExposureScan(
  input.publicPayloads ?? [],
  input.secrets ?? [],
);
```

So with no `secrets` supplied the scan is a guaranteed no-op, even when a real credential is sitting in the supplied `publicPayloads` (probe 04 `reportDefault`).

Live caller chains:

| Caller | Supplies `secrets`? | Supplies `publicPayloads`? |
|---|---|---|
| `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` | only if the caller passes `secrets` | only if the caller passes `publicPayloads` |
| `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` | `input.secrets` (undefined by default) | `input.publicPayloads` (undefined by default) |
| `scripts/validity-gates.ts#runSelfCheck` / `#runCollection` | CLI `--secret` only (`secretScanInputFromArgs`) | CLI `--public-payload` only |
| `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` | CLI `--secret` only | CLI `--public-payload` only |
| `scripts/release.ts#RELEASE_COMMANDS` | **never** | **never** |
| `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` fallback | `capabilityEnforcementReport({})` for authority only | — |
| `src/_elysia/app/src/routes/runs.ts` (web API) | yes — the only caller that scans real payloads with a real secret list | yes |

The CLI probe `probes/cli-stub-v9-*.out` shows the consequence on the real publication gate:

```
farmbench validity --evidence stub-v9-evidence.json
  → allowed:false (other gates missing), V9 pass:true (secrets=none)
farmbench validity --evidence stub-v9-evidence.json --public-payload '{"key":"sk-probe-…"}'
  → V9 pass:true                      # secret flag absent: scan never runs
farmbench validity --evidence stub-v9-evidence.json --public-payload '{"key":"sk-probe-…"}' --secret 'sk-probe-…'
  → V9 pass:false                     # scan runs because --secret was passed
```

## Works

- With real secrets supplied, the scan finds them, never echoes the value, and the V9 gate rejects the record.
- Variable names are correctly not treated as secret leaks.

## Broken or missing for an AI agent

1. **The release path never supplies secrets.** `scripts/release.ts#RELEASE_COMMANDS` invokes `validity:gates -- --collect …` and `farmbench publish --evidence …` with no `--secret` and no `--public-payload`. V9 therefore reports `secrets=none` on every release and can never fail on a leaked credential.
2. **No fail-closed requirement on an empty secret list.** A V9 record with `secrets: []` is indistinguishable from an honest "no secrets configured" run, so "I didn't scan" is published as `pass: true`.
3. **Nothing scans the actual artifacts the operator publishes.** The only live scan is in the Elysia dashboard route; the release flow does not feed leaderboards, manifests, reports or transcripts into `publicPayloads`.
4. **No source for secret values.** `OPENROUTER_API_KEY` is validated by `src/farmbench/settings.ts#loadSettings` but is never handed to `capabilityEnforcementReport`.

## Fix

- In `production-verifiers.ts#createProductionVerifiers`, default `secrets` to the configured credential values (e.g. `process.env['OPENROUTER_API_KEY']` when non-empty) and `publicPayloads` to the published artifacts being gated (the evidence object, leaderboard, manifest, report), and fail closed if no secret values are available on a release.
- Add `secretsProvided: number` / `publicPayloadsScanned: number` to `CapabilityEnforcementReport`, and make `evaluateSecurity` require both to be `> 0` before `pass` can be `true`.
- Thread `--secret` and `--public-payload` (or an env-derived list) into `scripts/release.ts#RELEASE_COMMANDS` and `scripts/validity-gates.ts#productionInputFromArgs`, so the production verifier and the evidence scan see the same inputs.

