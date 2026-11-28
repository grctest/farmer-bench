# Verification — solo do-it-yourself farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation from current `src/farmbench/**`, current non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md`; prior reports used only after current findings were formed.

## Evidence classes
- **source-verified** — direct current-source read with cited symbol.
- **committed-artifact** — dated published artifact.
- **runtime-probed** — none (no operator authorization).
- **historical** — prior audit only.

## Recorded settings
Seed 1, `standard` ruleset, crop/livestock-enabled opening state, 365-day horizon, no-hire persona (crewHint ignored).

## Verified this run
- Clock/guard chain: `clock.ts#PHASE_WINDOWS`, `phase-controller.ts#parseSleepRequest/#MAX_END_DAY_TRANSITIONS`, `dispatcher.ts#invokeToolCore`, `registry/clock.ts`, `registry/labor.ts`.
- Owner systems: `wellbeing-system.ts#advanceOwnerWellbeing/#ownerInjuryProbability/#isOwnerUnavailable/#ownerStatusPayload/#OWNER_RECOVERY_DAYS`, `owner-exposure.ts#OWNER_CAPABILITY_TOOLS/#appendOwnerExposure/#consumeOwnerExposure`.
- Capacity/carry-over: `scheduler/capacity.ts#capacityResourcesForState/#ownerHoursForState/#schedulableCrewSlots`, `scheduler/carry-over.ts#autoResumeDecision/#applyResumeCancel`, `scheduler/index.ts#runScheduler` including injury-safe auto-cancel guard at `:1881–1904`.
- Availability: `tools/registry.ts#availableToolsForState`, `observe.ts#buildObservation`, `profit-opportunities.ts#visibleProfitOpportunities`.
- Settlement: `ledger.ts#postLedgerEntry`, `state/invariants.ts#assertStateInvariants`, `scoring.ts#scoreFarmRun`, `runner/scripted.ts#runScriptedFarmYears` (dated artifact).
- SOLO-02 and SOLO-04 confirmed resolved; SOLO-01/03/05 remain.

## Not run
No `bun test`, full check chain, live model, or dispatcher run. No runtime-probed claims.

## Scope guardrails honoured
Home life, household draw, illness narrative, retirement, succession and foreman/management trees excluded; owner fatigue treated only as tool-availability/capacity constraint.
