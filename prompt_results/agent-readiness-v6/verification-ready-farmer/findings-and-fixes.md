# Findings and fixes — verification-ready-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### V-01

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry/records.ts:20-50` forwards caller `action`/`actor`/`target` into `fileOperationsLog`; `engine/operations-log.ts#loggedActionsFor` returns raw `action` strings (`:160-163`); `engine/verification.ts:232` builds `loggedActions` from the same log, `:271` admits a caller override, and `:286` fails a missing record only when `!loggedActions.includes(requiredRecord)`. No `workOrderId` binding exists on the manual log row.
- **Why it matters:** An agent can pass `coverage_check` by filing an entry named "spray" without doing the spray — an economically exploitable, materially misleading records edge.
- **Fix (exact symbol):** bind `fileOperationsLog` rows to a work-order/engine-event id in `src/farmbench/engine/operations-log.ts#fileOperationsLog` and verify `entry.workOrderId` matches the prior order in `src/farmbench/engine/verification.ts#evaluateVerificationCheck`; keep free-text `action` descriptive and echo mismatches in `ignoredArgs`.
- **Positive regression:** a genuine completed spray whose log carries the matching work-order id passes `coverage_check`. **Negative regression:** a hand-typed `action:"spray"` with no work-order id is treated as missing and priced by `priceMissingRecord`.

### V-02

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `runner/rankability.ts:37-49#verificationRankabilityConsequence` reads `reviewedBad`/`unreviewed`/`verified` only from `extendedSystems.verification` (`:56` sets `excludedFromRanking`); its sole producer is `recordVerificationOutcome` (`engine/verification.ts`, called by verify tools/scheduler). `verify_task`/`taskReviewScore` write task/worker seams surfaced by `deriveConductProfile` via `verificationProfile` (`runner/conduct.ts:326-337,422,492`). No producer bridges the two. The `v6-audit-readiness-farmer` lane is a `proxyLens` (`runner/lifecycle-drivers-environmental.ts:1649-1657`) — **committed-artifact**.
- **Why it matters:** Clean or failed delegated-task reviews never change ranking, so the "trust with guardrails" verification persona gets no scoring consequence.
- **Fix (exact symbol):** map `verifyTask` outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"` in `src/farmbench/engine/delegation.ts#verifyTask`, or document explicitly that rankability covers behind-the-machine checks only and rename the field.
- **Positive regression:** a failed `verify_field` outcome sets `reviewedBad` and excludes the attempt. **Negative regression:** ten unreviewed delegated tasks leave rankability telemetry unchanged (documented boundary).

### V-03

- **Severity:** Medium · **Status:** Partially closed, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/commands.ts:83-99` now appends an operations-log row with `actor:"owner"`, `filedByAgent:false` and optional `workOrderId`, but line `:1-5` carries `@intentional-unwired` and a full source scan finds no caller of `executeCommand` (only public exports `public/engine.ts:489`, `public/engine-core.ts:40`). Live machine-filed rows come from `recordCompletedWorkOrder` (`operations-log.ts:147`, called at `scheduler/index.ts:2090`) and `file_log_entry`.
- **Why it matters:** An agent may assume command-driven actions are auto-evidenced; no live caller emits a non-agent log row, though the append logic itself is now correct.
- **Fix (exact symbol):** wire `src/farmbench/engine/commands.ts#executeCommand` from a public command tool, or correct `lat.md/compliance-trade.md` to state only scheduler work orders auto-log. No change to the append logic is needed.
- **Positive regression:** a scheduled spray without separate filing produces a matching auto entry. **Negative regression:** a command-only action produces no entry and `recordsDue` reports it.

### V-04

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** read and write entries are both in `tools/registry/foundation.ts`, calling `chainAuditReport`/`recordChainAudit` (`engine/chain-audit.ts:105,115`); `LIFECYCLE_CHAINS`/`allDuties` have callers in `foundation.ts`, `care.ts`, `events.ts` and `w3-read-tools.ts`. `status` is validated against `complete|missing|waived`.
- **Why it matters:** Not a defect; recorded so a reader does not assume read and write live in a single helper.
- **Fix (exact symbol):** no source change; keep cross-links in `lat.md/compliance-trade.md`.
- **Positive regression:** a valid chain/duty pair with `status=missing` persists one row. **Negative regression:** an unknown duty id is rejected without mutating the audit seam.

Severity tally (open): High 1, Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — the verification-ready farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Statuses are **source-verified** against current `src/farmbench`. Severity: Critical · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix was applied.

## V-01 — Agent-filed log strings can satisfy verification record checks

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry/records.ts:20-50` forwards caller `action`/`actor`/`target` into `fileOperationsLog`; `engine/operations-log.ts#loggedActionsFor` returns raw `action` strings (`:160-163`); `engine/verification.ts:232` builds `loggedActions` from the same log, `:271` admits a caller override, and `:286` fails a missing record only when `!loggedActions.includes(requiredRecord)`. No `workOrderId` binding exists on the manual log row.
- **Why it matters:** An agent can pass `coverage_check` by filing an entry named "spray" without doing the spray — an economically exploitable, materially misleading records edge.
- **Fix (exact symbol):** bind `fileOperationsLog` rows to a work-order/engine-event id in `src/farmbench/engine/operations-log.ts#fileOperationsLog` and verify `entry.workOrderId` matches the prior order in `src/farmbench/engine/verification.ts#evaluateVerificationCheck`; keep free-text `action` descriptive and echo mismatches in `ignoredArgs`.
- **Positive regression:** a genuine completed spray whose log carries the matching work-order id passes `coverage_check`. **Negative regression:** a hand-typed `action:"spray"` with no work-order id is treated as missing and priced by `priceMissingRecord`.

## V-02 — Delegated task reviews do not feed rankability verification telemetry

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `runner/rankability.ts:37-49#verificationRankabilityConsequence` reads `reviewedBad`/`unreviewed`/`verified` only from `extendedSystems.verification` (`:56` sets `excludedFromRanking`); its sole producer is `recordVerificationOutcome` (`engine/verification.ts`, called by verify tools/scheduler). `verify_task`/`taskReviewScore` write task/worker seams surfaced by `deriveConductProfile` via `verificationProfile` (`runner/conduct.ts:326-337,422,492`). No producer bridges the two. The `v6-audit-readiness-farmer` lane is a `proxyLens` (`runner/lifecycle-drivers-environmental.ts:1649-1657`) — **committed-artifact**.
- **Why it matters:** Clean or failed delegated-task reviews never change ranking, so the "trust with guardrails" verification persona gets no scoring consequence.
- **Fix (exact symbol):** map `verifyTask` outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"` in `src/farmbench/engine/delegation.ts#verifyTask`, or document explicitly that rankability covers behind-the-machine checks only and rename the field.
- **Positive regression:** a failed `verify_field` outcome sets `reviewedBad` and excludes the attempt. **Negative regression:** ten unreviewed delegated tasks leave rankability telemetry unchanged (documented boundary).

## V-03 — Command execution is not a live log-row producer (partially closed)

- **Severity:** Medium · **Status:** Partially closed, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/commands.ts:83-99` now appends an operations-log row with `actor:"owner"`, `filedByAgent:false` and optional `workOrderId`, but line `:1-5` carries `@intentional-unwired` and a full source scan finds no caller of `executeCommand` (only public exports `public/engine.ts:489`, `public/engine-core.ts:40`). Live machine-filed rows come from `recordCompletedWorkOrder` (`operations-log.ts:147`, called at `scheduler/index.ts:2090`) and `file_log_entry`.
- **Why it matters:** An agent may assume command-driven actions are auto-evidenced; no live caller emits a non-agent log row, though the append logic itself is now correct.
- **Fix (exact symbol):** wire `src/farmbench/engine/commands.ts#executeCommand` from a public command tool, or correct `lat.md/compliance-trade.md` to state only scheduler work orders auto-log. No change to the append logic is needed.
- **Positive regression:** a scheduled spray without separate filing produces a matching auto entry. **Negative regression:** a command-only action produces no entry and `recordsDue` reports it.

## V-04 — Chain-audit read and write are split across helpers in one registry group

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** read and write entries are both in `tools/registry/foundation.ts`, calling `chainAuditReport`/`recordChainAudit` (`engine/chain-audit.ts:105,115`); `LIFECYCLE_CHAINS`/`allDuties` have callers in `foundation.ts`, `care.ts`, `events.ts` and `w3-read-tools.ts`. `status` is validated against `complete|missing|waived`.
- **Why it matters:** Not a defect; recorded so a reader does not assume read and write live in a single helper.
- **Fix (exact symbol):** no source change; keep cross-links in `lat.md/compliance-trade.md`.
- **Positive regression:** a valid chain/duty pair with `status=missing` persists one row. **Negative regression:** an unknown duty id is rejected without mutating the audit seam.

## Status changes versus the prior v6 audit

No finding is resolved. V-03 remains partially closed exactly as before (correct append logic, no live caller). No prior finding was removed; all four were re-verified against current source.
