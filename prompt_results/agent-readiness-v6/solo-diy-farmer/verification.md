# Verification — solo DIY farmer

**Method:** manual source audit only (`read`/`grep`/`glob`, `lat_search` attempted — returned no results, so direct reads/grep used). **No bash/shell, no tests, no lint/typecheck, no `lat check`, no live providers, no runtime probes** (operator override). Nothing outside `prompt_results/agent-readiness-v6/solo-diy-farmer/` was modified.

## lat.md / docs coverage
Read in full: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `community-welfare.md`, `livestock.md` (Apiary + Owner load §§), `tools.md`, `tool-plumbing.md` (Bees/System §§), `finance.md` (Ledger/Night §§), `README.md`, `CHANGELOG.md`. Headings + relevant sections grepped/read selectively: `tool-catalog.md`, `tool-domains.md`, `crop-operations.md`, `crops.md`, `finance-night.md`, `runner-internals.md`. Prompt-named `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` **do not exist** under `lat.md/` (SOLO-V6-06). `plans/`/`deferred/` not read (per prompt).

## Symbol existence / live-caller checks (source-verified)
PHASE_WINDOWS `engine/clock.ts:20`; parseSleepRequest `runner/phase-controller.ts:53`; MAX_END_DAY_TRANSITIONS same file `:26` (callers dispatcher `:1486`, phase-advance `:335`); clockToolEntries `tools/registry/clock.ts:11`; laborToolEntries `tools/registry/labor.ts:309`; advanceOwnerWellbeing/ownerInjuryProbability/isOwnerUnavailable/ownerStatusPayload/OWNER_RECOVERY_DAYS `wellbeing-system.ts:79,207,575,700,523` (callers: labor-system Night, observe tools, scheduler); OWNER_CAPABILITY_TOOLS/append/consume `owner-exposure.ts:138,54,80`; capacityResourcesForState/ownerHoursForState/schedulableCrewSlots `scheduler/capacity.ts:365,579,692` (callers: dispatcher, scheduler tick, activation, observe); autoResumeDecision/applyResumeCancel `carry-over.ts:640,759` (callers: scheduler tick, activation tool, scheduler registry); availableToolsForState/providerVisibleTools/exportToolSchemas `tools/registry.ts:745,771,837`; postLedgerEntry `ledger.ts:147`; assertStateInvariants `state/invariants.ts:118`; scoreFarmRun `scoring.ts:1033`; runScriptedFarmYears `runner/scripted.ts:232`. All named symbols exist with live callers; none invented.

## Historical leads
SOLO-02 verified present. SOLO-03 verified present with pre-handler throw caveat (stage 4). SOLO-04 not re-verified (grep found stale-paused paths in scheduler but not the described observation suppression) — labelled historical. SOLO-01 still open (stage 7).

## Not verified
Any runtime success, 365-day completion, profitability, second cycle, round-budget sufficiency under real agent play, and all proposed regression scenarios (proposed only). Schema parity for generated-fallback tools was assessed from registry construction (`registry.ts:584-638`, `input-schema-fallbacks.ts`) and existing parity tests were **not run**.
