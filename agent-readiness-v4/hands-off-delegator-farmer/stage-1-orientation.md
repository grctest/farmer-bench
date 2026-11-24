# Stage 1 — Orientation (hands-off delegation, v4)

The conduct-side quality metric is now honest, but the per-round observation still hides the autonomy dial.

**Works (FIXED HD-1).** `delegationQuality` (`src/farmbench/engine/worker-performance.ts:52-72`) now awards `reviewSource === 'auto' ? 0.6 : 1` for `reviewed_ok`, 0.1 for `reviewed_bad`, 0.3 for `failed`/`refused`, 0.6 for `done`/`verified`, and a neutral 0.5 when no task is scored. `reviewSource` is written by `verifyTask` (`delegation.ts:221`) and `advanceDelegationNight` (`:273`). `deriveConductProfile` publishes it as `delegationQualityPct` (`src/farmbench/runner/conduct.ts:346`).

**Still broken (HD-2).** `buildObservation` (`src/farmbench/engine/observe.ts`) has no `delegationQuality`, `reviewThreshold` or `autoVerify` field, and `set_autonomy_policy` is write-only. The agent cannot confirm the dial until Night fails work.
