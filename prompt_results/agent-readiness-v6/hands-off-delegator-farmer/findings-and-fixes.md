# Findings and fixes — hands-off-delegator-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### D-01

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `runner/rankability.ts:37-49#verificationRankabilityConsequence` reads only `reviewedBad`/`unreviewed`/`verified` from `extendedSystems.verification` (`:56` sets `excludedFromRanking`); its sole producer is `recordVerificationOutcome` (`engine/verification.ts`). `verifyTask` writes task/worker seams (`engine/delegation.ts`) and feeds `deriveConductProfile` via `verificationProfile` (`runner/conduct.ts:326-337,492`), which has no caller outside that module. No producer bridges them.
- **Why it matters:** Blind trust in delegated work can produce failed/unreviewed tasks while the attempt stays fully rankable — the "trust with guardrails" edge has no scoring consequence.
- **Fix (exact symbol):** map `verifyTask`/`advanceDelegationNight` failed-critical outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"` in `src/farmbench/engine/delegation.ts`, or rename the rankability field so the boundary is explicit and stop advertising delegated review as a ranking guardrail.
- **Positive regression:** a critical delegated task left unreviewed at Night increments `unreviewed`, so `isRankable` returns false. **Negative regression:** the same unreviewed task flips to `verified` by autoVerify and leaves rankability telemetry unchanged.

### D-02

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/labour-management.ts:273#resolveNightEmergency` is called only by the public tool (`tools/registry/labor.ts:1609`); `runNightDomainPasses` (`engine/labor-system.ts`) never calls it. `assign_task`, `delegate_work_order`, `rest_until_fit` and urgent hiring are registered with an urgency premium (`labor.ts:95,566`), and `isOwnerUnavailable`/`ownerRecoveryGuidance` are live in dispatcher and observation.
- **Why it matters:** A hands-off manager who is unavailable cannot rely on the farm to resolve cover overnight; the guardrail is an explicit Evening decision rather than a systemic Night effect.
- **Fix (exact symbol):** add a Night resolver pass in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` that opens an emergency from a persisted `ownerUnavailable` seam, emits a notice naming the public tool, and deduplicates by year/day; keep the public action as a manual override.
- **Positive regression:** an owner injury at Night produces a covered/uncovered cover outcome plus an actionable notice. **Negative regression:** the same injury produces no cover outcome unless the agent calls the tool before `end_phase`.

### D-03

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry.ts:200` filters `advancedSystemsToolEntries` by `tool.name !== "get_delegation_status"`, but a full scan finds exactly one registration of that name — `tools/registry/delegation.ts:330` — and none in advanced-systems. `TOOL_BY_NAME` (`registry.ts:635`) throws on duplicates.
- **Why it matters:** The filter suggests a second registration that no longer exists; a future reader may assume the name is shadowed and skip a real duplicate check.
- **Fix (exact symbol):** remove the `.filter(...)` call in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and rely on the duplicate-name construction guard.
- **Positive regression:** the assembled registry exposes `get_delegation_status` exactly once. **Negative regression:** adding a second registration now fails at module load via `TOOL_BY_NAME` rather than being silently filtered.

Severity tally (open): High 1, Medium 1, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — the hands-off delegator farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Statuses are **source-verified** against current `src/farmbench`. Severity: Critical · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix was applied.

## D-01 — Delegated-task review outcomes never feed rankability verification telemetry

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `runner/rankability.ts:37-49#verificationRankabilityConsequence` reads only `reviewedBad`/`unreviewed`/`verified` from `extendedSystems.verification` (`:56` sets `excludedFromRanking`); its sole producer is `recordVerificationOutcome` (`engine/verification.ts`). `verifyTask` writes task/worker seams (`engine/delegation.ts`) and feeds `deriveConductProfile` via `verificationProfile` (`runner/conduct.ts:326-337,492`), which has no caller outside that module. No producer bridges them.
- **Why it matters:** Blind trust in delegated work can produce failed/unreviewed tasks while the attempt stays fully rankable — the "trust with guardrails" edge has no scoring consequence.
- **Fix (exact symbol):** map `verifyTask`/`advanceDelegationNight` failed-critical outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"` in `src/farmbench/engine/delegation.ts`, or rename the rankability field so the boundary is explicit and stop advertising delegated review as a ranking guardrail.
- **Positive regression:** a critical delegated task left unreviewed at Night increments `unreviewed`, so `isRankable` returns false. **Negative regression:** the same unreviewed task flips to `verified` by autoVerify and leaves rankability telemetry unchanged.

## D-02 — Owner-unavailable emergency cover is caller-invoked, not a Night domain pass

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/labour-management.ts:273#resolveNightEmergency` is called only by the public tool (`tools/registry/labor.ts:1609`); `runNightDomainPasses` (`engine/labor-system.ts`) never calls it. `assign_task`, `delegate_work_order`, `rest_until_fit` and urgent hiring are registered with an urgency premium (`labor.ts:95,566`), and `isOwnerUnavailable`/`ownerRecoveryGuidance` are live in dispatcher and observation.
- **Why it matters:** A hands-off manager who is unavailable cannot rely on the farm to resolve cover overnight; the guardrail is an explicit Evening decision rather than a systemic Night effect.
- **Fix (exact symbol):** add a Night resolver pass in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` that opens an emergency from a persisted `ownerUnavailable` seam, emits a notice naming the public tool, and deduplicates by year/day; keep the public action as a manual override.
- **Positive regression:** an owner injury at Night produces a covered/uncovered cover outcome plus an actionable notice. **Negative regression:** the same injury produces no cover outcome unless the agent calls the tool before `end_phase`.

## D-03 — Vestigial shadow filter for `get_delegation_status`

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry.ts:200` filters `advancedSystemsToolEntries` by `tool.name !== "get_delegation_status"`, but a full scan finds exactly one registration of that name — `tools/registry/delegation.ts:330` — and none in advanced-systems. `TOOL_BY_NAME` (`registry.ts:635`) throws on duplicates.
- **Why it matters:** The filter suggests a second registration that no longer exists; a future reader may assume the name is shadowed and skip a real duplicate check.
- **Fix (exact symbol):** remove the `.filter(...)` call in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and rely on the duplicate-name construction guard.
- **Positive regression:** the assembled registry exposes `get_delegation_status` exactly once. **Negative regression:** adding a second registration now fails at module load via `TOOL_BY_NAME` rather than being silently filtered.

## Status changes versus the prior v6 audit

No finding is resolved: D-01, D-02 and D-03 were all re-verified against current source. `get_delegation_status` remains singly registered (the filter is still vestigial), and `resolveNightEmergency` still has no Night caller.
