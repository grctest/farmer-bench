# Findings and fixes — the hands-off delegator farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## D-01 — Delegated-task review outcomes never feed rankability verification telemetry

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `verificationRankabilityConsequence` reads only `reviewedBad`/`unreviewed`/`verified` from `extendedSystems.verification` (`runner/rankability.ts:37-49`), whose sole producer is `recordVerificationOutcome` (`engine/verification.ts:728`, from scheduler.ts). `verifyTask` writes task/worker seams (`engine/delegation.ts:221`) and feeds `deriveConductProfile` via `verificationProfile` (`runner/conduct.ts:318`), which has no caller outside that module.
- **Why it matters:** Blind trust in delegated work can produce failed or unreviewed tasks yet the attempt stays fully rankable; the "trust with guardrails" edge has no scoring consequence.
- **Fix:** Map `verifyTask`/`advanceDelegationNight` failed-critical outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"`, or rename the rankability field so the boundary is explicit and stop advertising delegated review as a ranking guardrail.
- **Positive regression:** A critical delegated task left unreviewed at Night increments `unreviewed`, so `shouldExcludeFromRanking` returns true.
- **Negative regression:** The same unreviewed task flips to `verified` by autoVerify and leaves rankability telemetry unchanged.

## D-02 — Owner-unavailable emergency cover is caller-invoked, not a Night domain pass

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `resolveNightEmergency` (`engine/labour-management.ts:273`) is called only by the public tool (`tools/registry/labor.ts:1608`); `runNightDomainPasses` (`engine/labor-system.ts:678`) never calls it. The alternatives `assign_task`, `delegate_work_order`, `rest_until_fit` and urgent hiring are registered with urgency premium (`:95,566`), and `isOwnerUnavailable`/`ownerRecoveryGuidance` are live in dispatcher and observation.
- **Why it matters:** A hands-off manager who is unavailable cannot rely on the farm to resolve cover overnight; the guardrail is an explicit Evening decision.
- **Fix:** Add a Night resolver pass that opens an emergency from a persisted `ownerUnavailable` seam and emits a notice naming the public tool; deduplicate by year/day.
- **Positive regression:** An owner injury at Night produces a covered or uncovered cover outcome plus an actionable notice.
- **Negative regression:** The same injury produces no cover outcome unless the agent calls the tool before end_phase.

## D-03 — Vestigial shadow filter for `get_delegation_status`

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `tools/registry.ts:200` filters `advancedSystemsToolEntries` by `tool.name !== "get_delegation_status"`, but a full-tree search finds exactly one registration of that name — `tools/registry/delegation.ts:330` — and none in `advanced-systems.ts`. `TOOL_BY_NAME` already throws on duplicates (`lat.md/tools.md:15`).
- **Why it matters:** The filter suggests a second registration that no longer exists; a future reader may assume the name is shadowed and skip a real check.
- **Fix:** Remove the `.filter(...)` call in `TOOL_REGISTRY` and rely on the duplicate-name construction guard.
- **Positive regression:** The assembled registry exposes `get_delegation_status` exactly once.
- **Negative regression:** Adding a second registration now fails at module load via `TOOL_BY_NAME` rather than being silently filtered.

