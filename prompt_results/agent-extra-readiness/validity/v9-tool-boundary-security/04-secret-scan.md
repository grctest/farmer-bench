# Stage 4 - Secret scan

## Does `secretExposureScan` find a real credential value in a public payload?

**Mechanically yes; on the release path it is never given one
(source-verified).**

```ts
export function secretExposureScan(payloads, secrets) {
  const serialized = JSON.stringify(payloads);
  return [...new Set(secrets.filter((secret) => secret.length > 0 && serialized.includes(secret)))];
}
```

(capabilities.ts:131-143). It is a substring scan of the serialized payloads
for each supplied secret value - exactly the documented "real credential
values, not names" approach.

## Where the inputs come from

- `capabilityEnforcementReport` scans `input.publicPayloads ?? []` against
  `input.secrets ?? []` (capabilities.ts:342-345).
- CLI inputs exist: `--secret <value>` and `--public-payload <json>` in
  `--self-check`/`--collect` (`secretScanInputFromArgs`,
  validity-gates.ts:569-583).
- **`RELEASE_COMMANDS` supplies neither** (release.ts:140-157), and
  `verifierInputFromArgs` only passes `--secret`/`--public-payload` when the
  `farmbench publish` CLI args contain them (publish-gate.ts:212-219). The
  release publish command passes only `--evidence`.
- The `publish-gate.ts#verifierInputFromArgs` does thread them if present, so
  the surface is reachable, just unused.

## Consequence

`exposedSecrets` is always `[]` in release, so V9's secret dimension cannot
fail. The V9 pass is then sourced from the capability matrix and the measured
boundary only.

## Also scanned

`probeNoSecretSchemas` (capabilities.ts:60-72) scans exported schemas for the
tokens `OPENROUTER_API_KEY`, `FARMBENCH_DATA_DIR`, `rawSeed`, `rngState`,
`futureWeather` - name-based, but as a schema-hygiene probe rather than a
leak proof.
