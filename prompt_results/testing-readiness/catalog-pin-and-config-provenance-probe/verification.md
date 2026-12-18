# Verification - catalog-pin and config-provenance probe

## Runtime probe

Seed `1`, no provider, no test suite:

```sh
bun /tmp/opencode/probe56.ts
```

It used the real catalog and engine, and a temp directory for the manifest
check. Results:

- `run.catalogHash === catalog.hash`: true;
- restore with the same hash: same state hash;
- restore / `createSession` with `deadbeef`: `TypeError` refusal;
- difficulty standard vs hard: different `runConfig` and different state hash;
- `buildResultProvenance` carries caller `rulesetId`, `livestockDetail`,
  `spatialCellM`;
- stance/inspection-only difference: not flagged by `detectAdapterDrift`,
  equal `adapterConfigDigest`;
- differing `rulesHash`: flagged;
- manifest verifies with the pinned catalog and rejects a swapped one.

## Source checks

- `facade.ts#createRun` 146-228 (pin at 223), `#restoreRun` 260-288,
  `#mergeRunConfig` 231-252.
- `dispatcher.ts#createSession` 409-417 and `#assertCatalogHashMatches`
  394-405.
- `catalog/loader.ts` 170-200 (fingerprint, cache, freeze).
- `run-manifest.ts` 83-165.
- `results.ts` 196-253, 574-604, 724-738, 1148-1158.
- `season/attempt.ts` 367-425 (`rulesHash` at 380) and 84-109
  (`attemptRunConfigIdentity`); `season/orchestration.ts` 46-65.
- `validity/bundles.ts` 86-116; `validity/disclosure.ts` 177-201.
- `cli/commands/replay.ts` 221-232, 357-368.

## Not re-probed

- A real on-disk catalog swap mid-season (would edit catalog data, which the
  prompt forbids); covered by the hash refusal paths.
- Full V1/V12 gate evaluation (needs a season evidence bundle).
- `bun test`, coverage, golden tests, the `check` chain and benchmark scripts
  were not run.
