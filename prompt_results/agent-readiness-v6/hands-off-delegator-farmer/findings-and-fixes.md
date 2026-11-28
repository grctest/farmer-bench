# Findings and fixes — the hands-off delegator farmer

Severity: **Critical** · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Statuses are **source-verified** against current `src/farmbench`; no runtime probe was executed.

## D-01 — Delegated-task review outcomes never feed rankability verification telemetry

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `verificationRankabilityConsequence` reads only `reviewedBad`/`unreviewed`/`verified` from `extendedSystems.verification` (`runner/rankability.ts:37-49`), whose sole producer is `recordVerificationOutcome` (behind-the-machine checks). `verifyTask` writes task/worker seams (`engine/delegation.ts`) and feeds `deriveConductProfile` via `verificationProfile` (`runner/conduct.ts:326-337,492`), which has no caller outside that module.
- **Why it matters:** Blind trust in delegated work can produce failed or unreviewed tasks yet the attempt stays fully rankable; the "trust with guardrails" edge has no scoring consequence.
- **Fix:** Map `verifyTask`/`advanceDelegationNight` failed-critical outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"`, or rename the rankability field so the boundary is explicit and stop advertising delegated review as a ranking guardrail.
- **Positive regression:** A critical delegated task left unreviewed at Night increments `unreviewed`, so `isRankable` returns false.
- **Negative regression:** The same unreviewed task flips to `verified` by autoVerify and leaves rankability telemetry unchanged.

## D-02 — Owner-unavailable emergency cover is caller-invoked, not a Night domain pass

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `resolveNightEmergency` (`engine/labour-management.ts:273`) is called only by the public tool (`tools/registry/labor.ts:1608`); `runNightDomainPasses` (`engine/labor-system.ts`) never calls it. The alternatives `assign_task`, `delegate_work_order`, `rest_until_fit` and urgent hiring are registered with an urgency premium, and `isOwnerUnavailable`/`ownerRecoveryGuidance` are live in dispatcher and observation.
- **Why it matters:** A hands-off manager who is unavailable cannot rely on the farm to resolve cover overnight; the guardrail is an explicit Evening decision.
- **Fix:** Add a Night resolver pass that opens an emergency from a persisted `ownerUnavailable` seam and emits a notice naming the public tool; deduplicate by year/day.
- **Positive regression:** An owner injury at Night produces a covered or uncovered cover outcome plus an actionable notice.
- **Negative regression:** The same injury produces no cover outcome unless the agent calls the tool before end_phase.

## D-03 — Vestigial shadow filter for `get_delegation_status`

- **Severity:** Low
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `tools/registry.ts:200` filters `advancedSystemsToolEntries` by `tool.name !== "get_delegation_status"`, but a full source scan finds exactly one registration of that name — `tools/registry/delegation.ts:330` — and none in advanced-systems. `TOOL_BY_NAME` (`registry.ts:635`) throws on duplicates.
- **Why it matters:** The filter suggests a second registration that no longer exists; a future reader may assume the name is shadowed and skip a real check.
- **Fix:** Remove the `.filter(...)` call in `TOOL_REGISTRY` and rely on the duplicate-name construction guard.
- **Positive regression:** The assembled registry exposes `get_delegation_status` exactly once.
- **Negative regression:** Adding a second registration now fails at module load via `TOOL_BY_NAME` rather than being silently filtered.
