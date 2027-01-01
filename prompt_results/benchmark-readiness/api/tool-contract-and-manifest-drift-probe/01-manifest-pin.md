# 1. Manifest pin

## Contract
`src/farmbench/api-manifest.json` records the sorted runtime export names and canonical fingerprint that `scripts/generate-api-manifest.ts` compares against (`lat.md/public-api.md#API surface`).

## Evidence
- Code: `scripts/generate-api-manifest.ts` imports `src/farmbench/index.ts`, takes `Object.keys(api).sort()`, and computes `fingerprint: canonicalHash(exports)`.
- Probe: manifest contains `schemaVersion: 1`, sorted `exports` (1111 entries) and a fingerprint.
- Probe: runtime root export count is 1122; the checked-in manifest is missing 11.

## What works
- The manifest format matches the generator exactly (same sorted names and hash).
- The generator is the single source of the pin.

## Gaps
- **Drift (P0/P1)**: the checked-in manifest is stale relative to `src/farmbench/index.ts`. `api:check` reports:
  ```
  public API manifest is out of date
    added exports: STANCE_FREEZE_ACTIONS, STANCE_LABELS, assertStanceContract, assertStanceLabelOnly, collectAutomatedValidityEvidenceWithStance, collectStanceSeparabilityEvidence, fairnessBundleFromSeason, fairnessRecomputationFromAttempts, runStanceFreezeProbe, stanceFreezeSummary, stanceLabel
  ```
- No removed exports.

## Fix
- Regenerate the pin with `bun run api:manifest` (after review) so the committed manifest matches the current root surface; land it in the same change that added the stance/fairness exports.

