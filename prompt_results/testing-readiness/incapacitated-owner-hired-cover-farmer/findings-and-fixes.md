# Findings and fixes — incapacitated owner with hired cover (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md change applied by this audit.

## Open findings

### F-1 — MEDIUM — `OWNER_CAPABILITY_TOOLS` cited in the wrong file (`S`,`R`)

Prompt cites `runner/dispatcher.ts#OWNER_CAPABILITY_TOOLS`; the dispatcher has no such symbol. Definition: `engine/owner-exposure.ts:137-143`; consumption via `requiredOwnerCapability` (`:163-166`), called at `dispatcher.ts:1089`. An auditor following the prompt path cannot find the capability map. Runtime probe (`R`) confirmed the map size (4) and two entries. Navigation drift only; runtime guard is present.
**Fix:** update the prompt/doc citation to `engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS`, or re-export the table from `dispatcher.ts` if the public seam is intended there. Add a `@lat` code reference at the definition site.

### F-2 — LOW — dispatcher recovery day prefers a constant over the live countdown (`S`,`R`)

`dispatcher.ts:1101-1106` computes `recoveryDays` from `OWNER_RECOVERY_DAYS[severity]` first, using `injury.recoveryDaysRemaining` only as fallback, and publishes `expectedRecoveryDay = clock.day + recoveryDays` (`:1117`). The observation path now uses the live value (`observe.ts:2743` ← `wellbeing-system.ts:518-519`; runtime-probed `day=100, remaining=2 → 102`). The two surfaces can disagree after a partial recovery roll.
**Fix:** derive `recoveryDays` from `injury.recoveryDaysRemaining` in `dispatcher.ts:1096-1117`, matching `ownerRecoveryGuidance`; assert dispatcher and observation agree in a test. *(Previously the whole observation path was flagged; that half is now fixed.)*

### F-3 — LOW — urgency premium cited in the wrong file (`S`)

Prompt attributes "urgency premium" to `engine/labour-management.ts`; `URGENCY_HIRE_PREMIUM_CENTS = 5_000` and its one-time application live in `tools/registry/labor.ts:95,559-569,682`. `labour-management.ts` owns market depth / `resignationRisk`. Navigation drift only.
**Fix:** correct citation to `tools/registry/labor.ts#URGENCY_HIRE_PREMIUM_CENTS`.

### F-4 — INFO — no full seeded injury→cover→recovery run (`R` partial)

Pure-function probes (`R`) confirmed capability mapping, unavailability, immobile/recovery constants and live recovery-day derivation; no full seeded game was run (no `bun`, no model provider authorisation).
**Fix:** run a seeded hazard-exposure scenario asserting exposure → injury → `OWNER_CAPABILITY_BLOCKED` with alternatives → single urgency premium → deterministic unlock after `OWNER_RECOVERY_DAYS[severity]`.

## Now-fixed (prior findings resolved in current source)

- **Observation `expectedRecoveryDay` now live-derived** — `observe.ts:2743` uses `ownerRecoveryGuidance` (`wellbeing-system.ts:518-519`, `day + max(0, recoveryDaysRemaining)`), runtime-probed; prior F-2 resolved on the observation side (narrowed to dispatcher only).
- **Owner view publishes blocked capabilities + alternatives every round** — `observe.ts:2739-2743`, `wellbeing-system.ts:506-514`; no gap.
- **`lat check` runnable** — passes via node (`R`).
