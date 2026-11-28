# Findings and fixes — the seasonal-hiring farmer

Severity: **Critical** · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Statuses are **source-verified** against current `src/farmbench`; no runtime probe was executed.

## H-01 — `resolveNightEmergency` has no Night caller; it is a caller-invoked public tool path

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `resolveNightEmergency` is defined at `engine/labour-management.ts:273` and called only from `tools/registry/labor.ts:1608` (the public `resolve_night_emergency` action). `runNightDomainPasses` (`engine/labor-system.ts`) has no call to it; the full source scan shows only the definition and that one tool import.
- **Why it matters:** The advertised "after-hours emergency cover" is not auto-resolved at Night; an agent that does not pre-commit the call before end_phase never gets the outcome, so the market-timing edge is optional rather than systemic.
- **Fix:** Invoke the resolver from `runNightDomainPasses` for any open `ownerUnavailable` exposure, with a dedup key and a notice naming `resolve_night_emergency`; keep the public action as a manual override.
- **Positive regression:** An owner injury at Night produces a covered or uncovered emergency outcome without an agent call.
- **Negative regression:** The same injury leaves no resolver outcome until the agent calls the tool in the next phase.

## H-02 — Reliability and no-show odds are caller-authored without a market ceiling

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `hire_worker` caps declared `skill` at the seeded week's maximum but takes `reliabilityScore` directly from the caller within `[0.6, 0.98]` and `noShowProb` within `[0, 0.4]` (`tools/registry/labor.ts:501-534`), while `hiringCostCents(seasonPhase, reliabilityScore)` charges a desperation premium only for reliability below 0.85 (`:569`). Candidate values are used as fallback only when the caller omits them (`:503-505,523`).
- **Why it matters:** An agent can declare top reliability and zero no-show probability at base cost, defeating the seeded market trade-off between cost and quality that the persona is supposed to time.
- **Fix:** Clamp declared reliability/no-show to the selected candidate (or the weekly ceiling) and echo ignored overrides in `ignoredArgs`, mirroring the existing skill ceiling.
- **Positive regression:** Hiring candidate index 3 with no overrides yields that candidate's skill, reliability and wage.
- **Negative regression:** A call declaring reliability 0.98 and noShowProb 0 is clamped to the candidate values and echoed as ignored.

## H-03 — Onboarding ramp remaining-days readout (RESOLVED)

- **Severity:** Medium (was open)
- **Status:** Closed in source — **source-verified**; runtime not re-probed.
- **Evidence:** `onboardingRampDaysRemaining` (`engine/labour-ramp.ts:67`) is now a live helper with elapsed-day logic (`labour-ramp.ts:92` gates task attendance), published as `rampDaysRemaining` by the hire tool (`tools/registry/labor.ts:702`) and consumed by observation (`engine/observe-alerts.ts:2206`) and task planning (`engine/task-assignments.ts:911`). `onboardingRampDays`/`planChore`/`rollTaskAttendance`/`workerAvailable`/`capacityResourcesForState` remain live.
- **Why it matters:** Formerly the ramp was only an internal input with no published completion path; the readout now exposes shrinking remaining days, closing the agent-friction gap.
- **Fix:** None needed; retain the published field and add a `rampComplete` boolean if a sharper terminal signal is desired.
- **Positive regression:** A low-skill hire shows a shrinking `rampDaysRemaining` and ends the ramp at the published skill.
- **Negative regression:** A hire past the ramp shows `rampDaysRemaining = 0` and no longer receives the ramp penalty.

## H-04 — Emergency reserve helpers are wired internally but not surfaced as a state readout

- **Severity:** Low
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `setLabourReserve` is called by the public tool (`tools/registry/labor.ts`); `reserveDrawCostCents` is called inside `resolveNightEmergency` (`engine/labour-management.ts`); `URGENCY_HIRE_PREMIUM_CENTS` is defined and used in the labor registry. No dedicated reserve-status read exists.
- **Why it matters:** No defect, but bond/wage numbers are only visible in tool results; recorded so the persona can be audited without assuming an absent helper.
- **Fix:** Add a `get_labour_reserve_status` read or include reserve fields in `get_worker_performance`.
- **Positive regression:** A set reserve is visible to the agent before the emergency.
- **Negative regression:** A second set with a different bond either replaces deterministically or returns `DUPLICATE_RESERVE`.
