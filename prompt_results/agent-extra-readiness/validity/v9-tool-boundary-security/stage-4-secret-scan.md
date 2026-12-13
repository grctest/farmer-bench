# Stage 4 - Secret scan

Question: does `secretExposureScan` find a real credential value in a public payload?

## What works

`secretExposureScan(payloads, secrets)` (`src/farmbench/validity/capabilities.ts:131-146`) serializes the payloads once and returns the deduplicated secret values that appear as substrings. `capabilityEnforcementReport` calls it with `input.publicPayloads ?? []` and `input.secrets ?? []` (`capabilities.ts:322-325`), and includes the result in `pass` (`capabilities.ts:333-337`). Operators can supply values and payloads with repeatable `--secret` and `--public-payload` flags (`scripts/validity-gates.ts:554-567`), and the help text says so (`validity-gates.ts:70-72`).

## What is broken

In the release workflow nothing supplies them: the `validity:gates --collect` step in `RELEASE_COMMANDS` (`scripts/release.ts:141-158`) has no `--secret` or `--public-payload`, and `productionInputFromArgs` (`scripts/validity-gates.ts:494-515`) carries no secrets. The default empty list is therefore honoured, `exposedSecrets` is always `[]`, and the V9 secret half cannot fail a release. The scan is also substring-only over `JSON.stringify`, so a secret split across fields or hidden by a `toJSON` is invisible.

## Fix

Source secret values from the provider environment (`providerSecrets` already exists in `src/farmbench/settings.ts`) inside the release step, and scan the actual public artifacts (report, leaderboard, release.json) rather than only operator-supplied payloads.

Runtime: not re-probed.
