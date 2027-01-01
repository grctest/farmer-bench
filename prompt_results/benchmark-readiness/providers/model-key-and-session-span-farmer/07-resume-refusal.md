# Stage 7 — Resume refusal

## Documented contract

`lat.md/season-workflows.md#Progress and resume` says `orchestrateSeason` refuses a resume unless horizon days, difficulty, observability, perturbation and the rules/catalog/scoring hashes match, and the session span is checked the same way.

## What works

- `src/farmbench/season/orchestration.ts#orchestrateSeason` (lines ~264–295) loads resumable manifests via `readResumableManifests`, loops `RUN_CONFIG_IDENTITY_FIELDS` and throws `RangeError('Cannot resume season with a changed <field>…')`, then compares `resumedSpan` to `requestedSpan` and throws `Cannot resume season with session span <n>: … ran with <m>`.
- Harness-failure manifests without `modelSettings` are skipped for span (they never rank).
- Test: `tests/unit/season/season-resume.test.ts` passed **2/2** (65.5 s), explicitly asserting rejections for `horizonDays` (daysPerAttempt 2), `difficulty: 'hard'`, `observability: 'noisy'`, `perturbation: 'reworded'`, and `sessionSpanDays: 30` (`/session span/`), plus foreign/unsealed/cross-season journal manifests.

## Broken or missing

- The span check is skipped for harness-failure manifests with no `modelSettings` (see stage 6). For those non-ranking attempts a changed span is allowed.
- Resume refusal depends on the journal manifest carrying `runConfigIdentity`; a manifest without it is rejected with `Cannot resume … carries no run-config identity` (good, fail-closed).

## Fix

- Persist `sessionSpanDays` in `runConfigIdentity` (stage 6) so the identity check covers span for every manifest and the separate skip-on-missing branch can be removed.
