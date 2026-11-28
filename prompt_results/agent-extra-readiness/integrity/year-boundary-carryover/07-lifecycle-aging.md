# Stage 7 — Lifecycle aging

Does `financialLifecyclesNight` carry calendar-keyed lifecycles across the boundary?

**What works (`source-verified`).** `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` is live via `src/farmbench/engine/finance-system.ts:119`; `lat.md/finance-night.md#Lifecycle and household` documents its calendar-keyed aging. Its domain helpers compare `(yearIndex, day)` expiry tuples, so amortized records do not reset at the crop-year boundary.

**What is broken/missing.** No agent-facing view of lifecycle ages or their year keys (`buildObservation` has no lifecycle-age field). See F1.

**Fix.** Add `lifecycle` age entries keyed by `(yearIndex, day)` to `Observation`. See F1 in `findings-and-fixes.md`.
