# Step 2 — Decide the contract

Every promise-valued call site either awaits or explicitly returns its result; no contract needed changing.

## Evidence

- **runtime-probed:** floating-promise gate green (step 1).
- **source-verified:** `src/farmbench/providers/session.ts:325` `runProviderDay` is async and consumed by the day loop; `season/orchestration.ts:177` `orchestrateSeason` is awaited by the CLI/season entry points; `persistence/archive.ts:212` `writeRunArchiveManifest` is awaited at archival boundaries.
- **source-verified:** `lat.md/providers.md` documents the adapter contract, session loop, retries and telemetry; no call site was found that starts work and returns before completion.

## Proposed work

None. If a future adapter introduces a fire-and-forget hook, it must be explicitly documented as intentional rather than suppressed with `void`.
