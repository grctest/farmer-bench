# Findings and fixes — seasonal-hiring-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### H-02

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry/labor.ts:501-534`: declared `skill` is capped at the seeded week's maximum, but `reliabilityScore` is taken from the caller within `[0.6,0.98]` (`:508-519`) and `noShowProb` within `[0,0.4]` (`:523-534`); candidate values are fallbacks only when the caller omits them (`:503-505,523`). `hiringCostCents(seasonPhase, reliabilityScore)` charges a desperation premium only below 0.85 (`labor.ts:569`).
- **Why it matters:** an agent can declare 0.98 reliability and zero no-show at base cost, defeating the seeded cost-versus-quality trade-off the persona should time.
- **Fix (exact symbol):** clamp declared reliability/no-show to the selected candidate (or weekly ceiling) in `src/farmbench/tools/registry/labor.ts#laborToolEntries`, mirroring the existing skill ceiling, and echo ignored overrides in `ignoredArgs`.
- **Positive regression:** hiring candidate index 3 with no overrides yields that candidate's skill, reliability and wage. **Negative regression:** a call declaring 0.98 reliability and noShowProb 0 is clamped to candidate values and echoed as ignored.

### H-04

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `setLabourReserve` is called by the public tool (`tools/registry/labor.ts:1522`); `reserveDrawCostCents` is called inside `resolveNightEmergency` (`engine/labour-management.ts:229,283`); `URGENCY_HIRE_PREMIUM_CENTS` is defined and used (`labor.ts:95,566`). No dedicated reserve-status read exists.
- **Why it matters:** no defect; bond/wage numbers are visible only in tool results. Recorded so the persona can be audited without assuming an absent helper.
- **Fix (exact symbol):** add a `get_labour_reserve_status` read in `src/farmbench/tools/registry/labor.ts` or include reserve fields in `get_worker_performance`.
- **Positive regression:** a set reserve is visible before the emergency. **Negative regression:** a second set with a different bond either replaces deterministically or returns `DUPLICATE_RESERVE`.

Severity tally (open): High 1, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **H-01 — resolved (source-verified).** Closed by: engine/labor-system.ts#createLaborSystem now calls `resolveNightEmergency` inside the Night pass (labor-system.ts:729); the public tool is no longer its only caller.

Carried from the prior audit (still confirmed closed):
- **Severity:** Medium (was open) · **Status:** **Closed in current source, source-verified**; runtime not re-probed.
- **Evidence:** `engine/labour-ramp.ts:67#onboardingRampDaysRemaining` has elapsed-day logic (`:92` gates attendance), is published as `rampDaysRemaining` by the hire tool (`tools/registry/labor.ts:703`), and is consumed by observation (`engine/observe-alerts.ts:2206`) and task planning (`engine/task-assignments.ts:911`). `onboardingRampDays`/`planChore`/`rollTaskAttendance`/`workerAvailable`/`cap
- **Why it matters:** the ramp now exposes shrinking remaining days with a completion path, closing the prior agent-friction gap.
- **Fix:** none needed; optionally add a `rampComplete` boolean for a sharper terminal signal. This finding is **removed from the open set**.
- **Positive regression:** a low-skill hire shows shrinking `rampDaysRemaining` and exits the ramp. **Negative regression:** a hire past the ramp shows `rampDaysRemaining = 0` with no penalty.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — the seasonal-hiring farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Statuses are **source-verified** against current `src/farmbench`. Severity: Critical · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix was applied.

## H-01 — `resolveNightEmergency` has no Night caller; it is a caller-invoked public tool path

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/labour-management.ts:273#resolveNightEmergency` is called only from `tools/registry/labor.ts:1609` (public `resolve_night_emergency`). `runNightDomainPasses` (`engine/labor-system.ts`) has no call to it; a full scan shows only the definition and the one tool import. `scheduler/index.ts:1900-2027` handles owner-unavailable pause/carry-over but does not invoke the resolver.
- **Why it matters:** The advertised after-hours cover is not auto-resolved at Night; an agent that does not pre-commit before `end_phase` never gets the outcome, so the market-timing edge is optional rather than systemic.
- **Fix (exact symbol):** invoke `src/farmbench/engine/labour-management.ts#resolveNightEmergency` from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` for an open `ownerUnavailable` exposure, with a year/day dedup key and a notice naming `resolve_night_emergency`; keep the public action as a manual override.
- **Positive regression:** an owner injury at Night produces a covered/uncovered outcome without an agent call. **Negative regression:** the same injury leaves no outcome until the agent calls the tool next phase.

## H-02 — Reliability and no-show odds are caller-authored without a market ceiling

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry/labor.ts:501-534`: declared `skill` is capped at the seeded week's maximum, but `reliabilityScore` is taken from the caller within `[0.6,0.98]` (`:508-519`) and `noShowProb` within `[0,0.4]` (`:523-534`); candidate values are fallbacks only when the caller omits them (`:503-505,523`). `hiringCostCents(seasonPhase, reliabilityScore)` charges a desperation premium only below 0.85 (`labor.ts:569`).
- **Why it matters:** an agent can declare 0.98 reliability and zero no-show at base cost, defeating the seeded cost-versus-quality trade-off the persona should time.
- **Fix (exact symbol):** clamp declared reliability/no-show to the selected candidate (or weekly ceiling) in `src/farmbench/tools/registry/labor.ts#laborToolEntries`, mirroring the existing skill ceiling, and echo ignored overrides in `ignoredArgs`.
- **Positive regression:** hiring candidate index 3 with no overrides yields that candidate's skill, reliability and wage. **Negative regression:** a call declaring 0.98 reliability and noShowProb 0 is clamped to candidate values and echoed as ignored.

## H-03 — Onboarding ramp remaining-days readout (RESOLVED)

- **Severity:** Medium (was open) · **Status:** **Closed in current source, source-verified**; runtime not re-probed.
- **Evidence:** `engine/labour-ramp.ts:67#onboardingRampDaysRemaining` has elapsed-day logic (`:92` gates attendance), is published as `rampDaysRemaining` by the hire tool (`tools/registry/labor.ts:703`), and is consumed by observation (`engine/observe-alerts.ts:2206`) and task planning (`engine/task-assignments.ts:911`). `onboardingRampDays`/`planChore`/`rollTaskAttendance`/`workerAvailable`/`capacityResourcesForState` remain live.
- **Why it matters:** the ramp now exposes shrinking remaining days with a completion path, closing the prior agent-friction gap.
- **Fix:** none needed; optionally add a `rampComplete` boolean for a sharper terminal signal. This finding is **removed from the open set**.
- **Positive regression:** a low-skill hire shows shrinking `rampDaysRemaining` and exits the ramp. **Negative regression:** a hire past the ramp shows `rampDaysRemaining = 0` with no penalty.

## H-04 — Emergency reserve helpers wired internally but not surfaced as a state readout

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `setLabourReserve` is called by the public tool (`tools/registry/labor.ts:1522`); `reserveDrawCostCents` is called inside `resolveNightEmergency` (`engine/labour-management.ts:229,283`); `URGENCY_HIRE_PREMIUM_CENTS` is defined and used (`labor.ts:95,566`). No dedicated reserve-status read exists.
- **Why it matters:** no defect; bond/wage numbers are visible only in tool results. Recorded so the persona can be audited without assuming an absent helper.
- **Fix (exact symbol):** add a `get_labour_reserve_status` read in `src/farmbench/tools/registry/labor.ts` or include reserve fields in `get_worker_performance`.
- **Positive regression:** a set reserve is visible before the emergency. **Negative regression:** a second set with a different bond either replaces deterministically or returns `DUPLICATE_RESERVE`.

## Status changes versus the prior v6 audit

| Prior finding | Status now | Evidence |
|---|---|---|
| H-01 no Night resolver caller | still open | source-verified |
| H-02 caller reliability/no-show | still open | source-verified |
| H-03 ramp readout | **RESOLVED — removed from open set** | source-verified (`labour-ramp.ts:67`, `labor.ts:703`) |
| H-04 no reserve readout | still open | source-verified |
