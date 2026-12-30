# 05 V9 record

## Scope

Is `capabilityEnforcementReport` built from measured inputs, or from a bare `declaredToolsOnly` boolean?

## Shape of the record

`src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` takes `{ declaredTools?, exposedTools?, declaredToolsOnly?, publicPayloads?, secrets?, … }` and returns:

```ts
{
  declaredToolsOnly,          // measured?.declaredToolsOnly ?? input.declaredToolsOnly ?? false
  forbiddenCapabilities,      // capabilityMatrix() probes that are denied === false
  exposedSecrets,             // secretExposureScan(publicPayloads ?? [], secrets ?? [])
  pass: declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0,
  authorityLiveness,          // advisory only
  architectureGateEvidence,   // advisory only
  errataGateEvidence,         // advisory only
}
```

So the record *does* prefer a measurement when both lists are present (it overrides the boolean), and it fails closed when neither is present (`declaredToolsOnly: false`).

## Measured, but the measurement cannot fail

`probes/probe-05-v9-record.seed1.ts` at seed 1:

| Input | Result |
|---|---|
| `capabilityEnforcementReport({ declaredToolsOnly: true })` | `pass: true` (bare boolean accepted) |
| `capabilityEnforcementReport({ declaredToolsOnly: true, publicPayloads: [leak] })` | `pass: true`, `exposedSecrets: []` |
| `capabilityEnforcementReport({ declaredTools, exposedTools })` with live lists | `declaredToolsOnly: true`, `pass: true` |
| `createProductionVerifiers()` → `results.security` | `declaredToolsOnly: true`, `forbiddenCapabilities: []`, `exposedSecrets: []`, `pass: true` |

Two independent problems keep this record from being able to fail:

1. **The measured lists are the same derivation** — `providerVisibleTools()` and `exportToolSchemas()` → always equal (`03-boundary-measurement.md`).
2. **The secret list is empty** — `secretExposureScan(…, [])` → always `[]` (`04-secret-scan.md`).

The only remaining V9 failure surface is `capabilityMatrix()`: three static probes over the registry (shell/file/network tool names, secret tokens in schema JSON, oracle tool names). Those scan `listTools()` (the 527-entry registry), which is static at module load and cannot observe runtime state or a leaked value. On this tree all three deny correctly, so `forbiddenCapabilities` is always `[]`.

`scripts/validity-gates.ts#runSelfCheck` copies `evidence.v9` into the top-level `capabilities` field (`declaredToolsOnly`, `forbiddenCapabilities`, `exposedSecrets`, `pass`), so the self-check readout is the same record that never fails.

## Works

- A record built from measured lists *does* override a supplied `declaredToolsOnly` boolean, and missing both fails closed.
- `pass` is a conjunction of the three conditions; a non-empty `forbiddenCapabilities` or `exposedSecrets` flips it to `false`.
- `authorityLiveness`, architecture and errata evidence are attached as explicit advisory fields and do not enter `pass`, matching `lat.md/validity.md#Authority evidence`.

## Broken or missing for an AI agent

1. **Bare boolean fallback is still reachable by API callers.** `capabilityEnforcementReport({ declaredToolsOnly: true })` passes with no measured inputs; `lat.md/validity-evidence.md` claims "it requires both declared and exposed tool lists … (no boolean fallback)". The fallback is retained in the implementation.
2. **The V9 evidence string omits measured quantities.** `evaluateSecurity` prints `declaredToolsOnly=…; forbidden=none; secrets=none; verified=…` but not the count of compared tools, the number of secrets scanned or the payload count — an operator cannot tell `secrets=none` apart from "no scan configured".
3. **`runSelfCheck`'s `capabilities` field is a projection of the evidence, not an independent harness result.** It reads `evidence.v9` rather than calling `capabilityMatrix()` directly, so a bug in the collector would be invisible.

## Fix

- Remove the `input.declaredToolsOnly` fallback from `capabilityEnforcementReport` (or make it an explicit error) so a record without both lists fails closed, as the docs promise.
- Extend the report with `measured: { declared: n, exposed: n, secretsScanned: n, payloadsScanned: n }` and render those counts in `evaluateSecurity`'s evidence string.
- In `scripts/validity-gates.ts#runSelfCheck`, compute `capabilities` from a fresh `capabilityEnforcementReport({ declaredTools: …, exposedTools: …, secrets, publicPayloads })` rather than copying `evidence.v9`.

