# Findings and fixes — incapacitated owner with hired cover

Ranked by severity. All findings are **source-verified**; no seeded run or live model was executed. No fix was applied.

## F-1 — MEDIUM — `OWNER_CAPABILITY_TOOLS` cited in the wrong file

- Prompt cites `src/farmbench/runner/dispatcher.ts` for `OWNER_CAPABILITY_TOOLS`; the dispatcher has no such symbol. Definition: `src/farmbench/engine/owner-exposure.ts:137`. Dispatcher consumption is via `requiredOwnerCapability` at `owner-exposure.ts:163-166`, imported and called at `dispatcher.ts:1086`.
- Effect: an auditor following the prompt path cannot locate the capability map; doc/source navigation drift only — the runtime guard is present.
- Fix: update the prompt/doc citation to `engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS`, or re-export the table from `dispatcher.ts` if the public seam is intended to live there. Add a `@lat` code reference at the definition site.

## F-2 — LOW — owner recovery/ramp constants lack a published observation of the clearing day

- `dispatcher.ts:1114` emits `expectedRecoveryDay = clock.day + recoveryDays`, and `observe.ts:2637` publishes `expectedRecoveryDay`, but it is derived from `OWNER_RECOVERY_DAYS[severity]` (`dispatcher.ts:1098-1103`) rather than from the live `recoveryDaysRemaining`. If a partial recovery roll shortens the seam, the published day can be later than the actual unlock.
- Fix: compute `expectedRecoveryDay` from `state.clock.day + (injury?.recoveryDaysRemaining ?? 0)` in both `dispatcher.ts:1098-1114` and `observe.ts:2637`, and assert equality in a test.

## F-3 — INFO — no runtime confirmation of injury roll / cover continuation

- No `bun` binary on PATH, no live-model authorisation. `lat check` also failed on broken `@lat.md/core` / `@lat.md/stemmer` module resolution.
- Fix: run a seeded hazard-exposure scenario asserting: exposure → injury seam → `OWNER_CAPABILITY_BLOCKED` with alternatives → hired cover premium once → deterministic unlock after `OWNER_RECOVERY_DAYS[severity]`.
