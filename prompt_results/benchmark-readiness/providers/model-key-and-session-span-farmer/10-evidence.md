# Stage 10 — Evidence

## What was run

- Probe `/tmp/model-key-probe.ts` (deterministic, two providers with the same `modelKey`):
  - `buildModelCostReports` → separate rows `opencode` (median 9250) and `openrouter` (median 1200), `runCount:2` each, cost `120` at rate 2, `null` without rate, throws on `-1`/`NaN`.
  - `attemptRunConfigIdentity` with the real catalog → the seven documented identity fields and hashes; `RUN_CONFIG_IDENTITY_FIELDS` confirms span is absent.
  - `SESSION_SPAN_DAYS` → `[1,7,30,90,365]`.
- Probe `/tmp/persistence-probe.ts` → `runDirectoryPath` safely encodes `modelKey: '../../escape'` as `~..%2F..%2Fescape` under `runs/`.
- Probe `/tmp/provider-probe.ts` → `spanBucketFor`/`conversationModeFor` values.
- Tests: `tests/unit/season/season-resume.test.ts` → **2 pass / 0 fail** (covers all identity-field rejections plus session span 30, and foreign/unsealed journal rejection). `tests/unit/season/orchestration-manifest.test.ts` → 7 pass / 0 fail (records non-default span 7, omits default 1).

## Broken or missing

- No committed unit test exercises the V10 per-provider count with two providers sharing a model name; the defect in `publish-gate.ts` was found by code inspection.
- The scripted two-provider season full-run was not executed here (each attempt is ~24 s and the suite multiplies); separation was proved at the report/aggregation and directory-encoding layers instead.

## Fix

- Add a focused test for `rankedCountFromAttempts` (via `evaluatePublicationGate` or by exporting the helper) with two providers sharing a model name and assert the per-provider minimum.
- Add a `sessionSpanDays` assertion to `AttemptRunConfigIdentity` after adding the field.
