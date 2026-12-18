# 04 · Secret scan: `secretExposureScan` and the release wiring

## What the docs say

`lat.md/validity-evidence.md#Capabilities and disclosure` (line 29):
`secretExposureScan` "scans real credential values (scanning variable names is
not evidence of leakage) and reports matches only as
`secret[index]:sha256:<prefix>` labels, never the credential itself."

`lat.md/validity.md#Independent verifiers` (line 69) says V9 "recomputes the
tool boundary and secret scan".

## What the code does

`secretExposureScan(payloads, secrets)` (`src/farmbench/validity/capabilities.ts:136-149`):

```
const serialized = JSON.stringify(payloads);
secrets.forEach((secret, index) => {
  if (secret.length === 0 || !serialized.includes(secret)) return;
  matched.add(`secret[${index}]:sha256:${canonicalHash(secret).slice(0,12)}`);
});
```

`capabilityEnforcementReport` calls it with `input.publicPayloads ?? []` and
`input.secrets ?? []` (`capabilities.ts:348-351`). Its own doc comment states
the default is deliberately empty ("scanning for variable *names* is not
evidence of leakage", `capabilities.ts:322-328`).

## The release path never supplies a secret or a payload

| Seam | What it forwards |
| --- | --- |
| `scripts/release.ts#RELEASE_COMMANDS` (`scripts/release.ts:118-191`) | `validity:gates --collect --base … --calibration-evidence … --baseline committed --out …` and later `farmbench publish --evidence … --collect-harness`. No `--secret`, no `--public-payload`, no `--board`, no `--season-seed`. |
| `scripts/validity-gates.ts#productionInputFromArgs` (`validity-gates.ts:512-533`) | only `--season-seed`, `--season-seed-salt`, `--archive-dir`. It never parses `--secret`/`--public-payload`, even though the same script's `secretScanInputFromArgs` (`validity-gates.ts:571-585`) does so for the evidence collector. |
| `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`production-verifiers.ts:112-119`) | spreads `secrets`/`publicPayloads` only when the caller supplied them; otherwise the empty defaults apply. |
| `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` (`publish-gate.ts:212-260`) | does parse `--secret`/`--public-payload`, so `farmbench publish` *can* scan them - but the release calls it without either. |

`SECRET_TOKENS` in `probeNoSecretSchemas` (`capabilities.ts:33-39,61-73`) is a
different check: it scans the static schema export for variable *names* such as
`OPENROUTER_API_KEY`. It is not a value scan and cannot find a credential.

The only other secret check in the release is `scripts/check-security.ts`
(`scripts/release.ts:120`), which scans `src`, `scripts`, `tests` and `docs` for
committed key patterns. It never looks at run artifacts, transcripts,
leaderboards or other published payloads.

## The stub probe, statically

The prompt's probe is: supply a stub `declaredToolsOnly: true` with a real
secret in a public payload and see whether V9 still passes. The operator
constraint forbids running it; the static trace is:

```
bun run validity:gates -- --collect --base stub.json \
  --secret sk-real-value --public-payload '{"leak":"sk-real-value"}'
```

with `stub.json = { "security": { "declaredToolsOnly": true,
"forbiddenCapabilities": [], "exposedSecrets": [] } }`.

1. `normalizeEvidenceBase` accepts `security` in `inputKeys`
   (`validity-gates.ts:445-459`) and maps it to `input.security`.
2. `collectAutomatedValidityEvidence` computes
   `security: base.security ?? capabilityEnforcementReport({...})`
   (`src/farmbench/validity/evidence.ts:497-504`). The stub wins, so the scan
   that would have seen `sk-real-value` is skipped.
3. The production verifier is built by `productionInputFromArgs(args)`
   (`validity-gates.ts:681-683`), which drops `--secret`/`--public-payload`;
   its recomputation is clean.
4. `evaluateSecurity` (`src/farmbench/validity/gates.ts:1072-1095`) sees a
   clean stub and a clean recomputation → **V9 passes**.

Even without the stub, omitting `--secret` while passing the payload (or vice
versa) yields no match, and the release passes neither. On `farmbench publish`,
passing both flags *would* make the verifier dirty and fail V9 - so the
detection exists only when an operator hand-supplies the credential value on
argv.

## Other defects in the scan

- **JSON-escape evasion** (M-5): matching is against `JSON.stringify(payloads)`.
  A secret containing `"`, `\`, a control character or certain unicode is
  serialized escaped, so `serialized.includes(secret)` misses it. Example:
  secret `ab"cd` appears as `ab\"cd`. A secret stored in a `Map`/`Set`, or
  hidden by a `toJSON` method, is also invisible.
- **Throws instead of failing closed**: a cyclic payload or `BigInt` makes
  `JSON.stringify` throw, and `capabilityEnforcementReport` does not catch it,
  so evidence collection crashes rather than producing a failing V9.
- **Secrets on argv** (M-7): `--secret` is the only source of real values
  (`publish-gate.ts:233`), which exposes them in process listings and shell
  history. There is no env/file source (e.g. `OPENROUTER_API_KEY` from the
  environment or the settings module) even though those credentials are already
  loaded by `src/farmbench/settings.ts#loadSettings`.

## Fixes

1. Give `productionInputFromArgs` the same `--secret`/`--public-payload` parsing
   as `secretScanInputFromArgs`, so the verifier and the evidence scan see the
   same inputs.
2. Make the release step scan by default: collect configured credential values
   from the environment/settings (`OPENROUTER_API_KEY`, `OPENCODE_API_KEY`, ...)
   and scan the release artifacts the workflow already produces
   (`dist/validity-evidence-collection.json`, the season manifest, leaderboard
   and reports), rather than requiring an operator to paste secrets.
3. Do not let a caller-supplied `security` section override a measured report
   when the caller also supplied scan inputs; either reject the combination or
   merge (a supplied stub may never *remove* a measured exposure).
4. Normalize payloads to a canonical, lossless form before scanning (use
   `canonicalStringify` and also compare decoded values, not only the serialized
   text), handle `Map`/`Set`/`toJSON`, and treat serialization failure as a
   failing scan (return a sentinel `secret[?]:unscannable` label) rather than
   throwing.
5. Read secret values from a file descriptor or environment variable, not argv.
