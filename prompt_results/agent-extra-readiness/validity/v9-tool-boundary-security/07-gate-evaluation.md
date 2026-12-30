# 07 Gate evaluation

## Scope

Does `ValidityGateId` V9 fail closed on forbidden capabilities, exposed secrets, or missing declared-tool evidence?

## Gate exists and fails closed on its inputs

`src/farmbench/validity/gate-ids.ts#GATE_IDS` includes `V9`, `STRICT_RELEASE_GATE_IDS` is the same array, and `src/farmbench/validity/gates.ts#GATE_NAMES` names V9 `Tool-boundary security`.

`src/farmbench/validity/gates.ts#evaluateSecurity`:

```ts
const clean = (report) =>
  report.declaredToolsOnly === true &&
  report.forbiddenCapabilities.length === 0 &&
  report.exposedSecrets.length === 0;
const recomputed = verifySecurity === undefined ? null : verifySecurity();
const verified = recomputed !== null && clean(recomputed);
const pass = clean(security) && verified;
```

`probes/probe-07-gate-evaluation.seed1.ts` exercises every branch:

| Case | V9 `pass` | evidence |
|---|---|---|
| clean evidence + clean verifier | `true` | `declaredToolsOnly=true; forbidden=none; secrets=none; verified=true (verifier present)` |
| `forbiddenCapabilities: ['shell/files/network']` | `false` | `forbidden=shell/files/network` |
| `exposedSecrets: ['secret[0]:sha256:0123456789ab']` | `false` | `secrets=secret[0]:sha256:0123456789ab` |
| `declaredToolsOnly: false` | `false` | `declaredToolsOnly=false` |
| verifier omitted | `false` | `verified=false (verifier missing)` |
| verifier returns `null` | `false` | `verified=false (verifier unavailable)` |
| verifier disagrees with evidence | `false` | `verified=false (verifier present)` |
| V9 section absent | `false` | `required evidence was not supplied` |

`validityReleaseReport` sets `publishable` only when every evaluated gate passes **and** `isStrictReleaseProfile(passedIds)` (all 13 ids present). So V9 is genuinely mandatory, not conditional.

## Works

- V9 is an always-on gate (V1–V9 plus V13 in `evaluateValidityGates`), so a missing V9 section is a hard fail.
- The verifier is mandatory: no verifier, `null` verifier or disagreeing verifier all fail.
- Evidence strings name the failing field and the observed value, per `lat.md/validity.md#Publication gates`.

## Broken or missing for an AI agent

1. **The gate can never see a real violation on the release path.** The inputs it evaluates (boundary measurement, secret scan) are structurally unable to be non-clean (`03`, `04`), so `pass: true` is not evidence of anything.
2. **`verified` is not an independent recomputation.** `verifySecurity` in `createProductionVerifiers` recomputes the same tautological boundary and the same empty secret scan.
3. **The evidence string omits measurement counts** — `secrets=none` does not distinguish "scanned zero secrets" from "sufficient scan".
4. **`capabilityMatrix()` probes only `listTools()`** (registry, not provider-visible aliases) and only static name/description regexes; a runtime capability (e.g. a tool that could read `rawSeed` from state) is out of scope for the probe.

## Fix

- Have `evaluateSecurity` require positive measurement counts (`declared > 0`, `exposed > 0`, `secretsScanned > 0`, `payloadsScanned > 0`) in both the evidence and the recomputed report before `clean` can be true.
- Make the verifier independent: recompute the declared surface from the committed tool manifest and the secret scan from the operator environment/artifacts rather than re-deriving from the same registry call.
- Widen `capabilityMatrix()` to iterate `providerVisibleTools()` so alias entries are covered.

