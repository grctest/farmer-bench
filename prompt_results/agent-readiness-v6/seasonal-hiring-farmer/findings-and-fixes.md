# Findings and fixes — the seasonal-hiring farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## H-01 — `resolveNightEmergency` has no Night caller; it is a caller-invoked public tool path

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `resolveNightEmergency` is defined at `engine/labour-management.ts:273` and called only from `tools/registry/labor.ts:1608` (the public `resolve_night_emergency` action). `runNightDomainPasses` (`engine/labor-system.ts:678`) has no call to it; the full-tree caller scan shows only the definition and that one tool import.
- **Why it matters:** The advertised "after-hours emergency cover" is not auto-resolved at Night; an agent that does not pre-commit the call before end_phase never gets the outcome, so the market-timing edge is optional rather than systemic.
- **Fix:** Invoke the resolver from `runNightDomainPasses` for any open `ownerUnavailable` exposure, with a dedup key and a notice naming `resolve_night_emergency`; keep the public action as a manual override.
- **Positive regression:** An owner injury at Night produces a covered or uncovered emergency outcome without an agent call.
- **Negative regression:** The same injury leaves no resolver outcome until the agent calls the tool in the next phase.

## H-02 — Reliability and no-show odds are caller-authored without a market ceiling

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `hire_worker` caps declared `skill` at the seeded week's maximum (`tools/registry/labor.ts:395-422`) but takes `reliabilityScore` directly from the caller within `[0.6, 0.98]` and `noShowProb` within `[0, 0.4]` (`:499-531`), while `hiringCostCents(seasonPhase, reliabilityScore)` charges a desperation premium only for reliability below 0.85 (`:569`).
- **Why it matters:** An agent can declare top reliability and zero no-show probability at base cost, defeating the seeded market trade-off between cost and quality that the persona is supposed to time.
- **Fix:** Clamp declared reliability/no-show to the selected candidate (or the weekly ceiling) and echo ignored overrides in `ignoredArgs`, mirroring the existing skill ceiling.
- **Positive regression:** Hiring candidate index 3 with no overrides yields that candidate's skill, reliability and wage.
- **Negative regression:** A call declaring reliability 0.98 and noShowProb 0 is clamped to the candidate values and echoed as ignored.

## H-03 — `onboardingRampDays` is live but the ramp is only an input to task/attendance planning

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `onboardingRampDays` (`engine/labour-ramp.ts:54`) is called by `labour-management.ts` and published by the hire tool (`tools/registry/labor.ts:701`); a remaining-days helper at `labour-ramp.ts:72` uses elapsed days. `planChore`, `rollTaskAttendance`, `workerAvailable` and `capacityResourcesForState` are all live.
- **Why it matters:** The ramp is real, but an agent reading only the published `onboardingDays` does not see when it completes; the "constant remaining-days read" failure the prompt warns about is avoided only by the internal helper.
- **Fix:** Publish `onboardingRemainingDays` and `rampComplete` on `get_worker_performance`/observation with the next enabling tool.
- **Positive regression:** A low-skill hire shows a shrinking remaining-days readout and ends the ramp at skill 0.8.
- **Negative regression:** A hire past the ramp still shows a positive remaining-days value.

## H-04 — Emergency reserve helpers are wired internally but not surfaced as a state readout

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `setLabourReserve` is called by the public tool (`tools/registry/labor.ts:1521`); `reserveDrawCostCents` is called inside `resolveNightEmergency` (`engine/labour-management.ts:283`); `URGENCY_HIRE_PREMIUM_CENTS` is defined and used in the same labor registry (`:95,566`).
- **Why it matters:** No defect, but the bond/wage numbers are only visible in tool results; record so the persona can be audited without assuming an absent helper.
- **Fix:** Add a `get_labour_reserve_status` read or include reserve fields in `get_worker_performance`.
- **Positive regression:** A set reserve is visible to the agent before the emergency.
- **Negative regression:** A second set with a different bond either replaces deterministically or returns `DUPLICATE_RESERVE`.

