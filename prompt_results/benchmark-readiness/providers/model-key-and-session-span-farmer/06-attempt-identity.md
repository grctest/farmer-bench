# Stage 6 — Attempt identity

## Documented contract

`lat.md/season-workflows.md#Progress and resume` says `orchestrateSeason` persists an `AttemptRunConfigIdentity` on every manifest and refuses a resume unless horizon days, difficulty, observability, perturbation and the rules/catalog/scoring hashes match exactly, “the session span is checked the same way”. The audit prompt asks whether identity pins horizon, difficulty, observability, perturbation, session span and the rules/catalog/scoring hashes.

## What works

- `src/farmbench/season/orchestration.ts#AttemptRunConfigIdentity` carries `horizonDays`, `difficulty`, `observability`, `perturbation`, `rulesHash`, `catalogHash`, `scoringHash`.
- `src/farmbench/season/orchestration.ts#RUN_CONFIG_IDENTITY_FIELDS` lists those seven fields; `attemptRunConfigIdentity` (`src/farmbench/season/attempt.ts`) resolves the run config from the catalog and returns the identity from the same selection `executeAttempt` uses.
- Probe (`/tmp/model-key-probe.ts`): `RUN_CONFIG_IDENTITY_FIELDS` = `["horizonDays","difficulty","observability","perturbation","rulesHash","catalogHash","scoringHash"]`; identity resolved with real `rulesHash`/`catalogHash`/`scoringHash` values.

## Broken or missing

- **Medium — `sessionSpanDays` is not in the persisted `AttemptRunConfigIdentity`.** The identity frozen on the manifest does not include span; span lives only in `manifest.modelSettings.sessionSpanDays`. `orchestrateSeason` checks it separately (`requestedSpan` / `manifest.modelSettings.sessionSpanDays`) and skips the check when `modelSettings === undefined` (harness-failure manifests). A consumer reading only `runConfigIdentity` cannot detect a span change, and a fully harness-failed season can be resumed with a different span.
- Info: `RUN_CONFIG_IDENTITY_FIELDS` is typed `satisfies readonly (keyof AttemptRunConfigIdentity)[]`, so adding span requires adding it to the identity interface and to `attemptRunConfigIdentity`.

## Fix

- Add `sessionSpanDays` to `AttemptRunConfigIdentity` (default `1`), populate it in `attemptRunConfigIdentity` from `options.sessionSpanDays ?? 1`, add it to `RUN_CONFIG_IDENTITY_FIELDS`, and remove the separate (skip-on-missing) span check or keep it as a redundant assertion. Update `lat.md` and the season-resume test expectations accordingly.
