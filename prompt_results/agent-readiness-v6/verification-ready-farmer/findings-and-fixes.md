# Findings and fixes — the verification-ready farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## V-01 — Agent-filed log strings can satisfy verification record checks

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `file_log_entry` forwards caller `action`/`actor`/`target` straight into `fileOperationsLog` (`tools/registry/records.ts:20-50`); `loggedActionsFor` returns the raw `action` strings (`engine/operations-log.ts:160`); `evaluateVerificationCheck` fails a missing record only when `!loggedActions.includes(requiredRecord)` (`engine/verification.ts:284`), and the scheduler builds `loggedActions` from the same log (`tools/registry/scheduler.ts:728,749`).
- **Why it matters:** An inspection can be passed by filing an entry named "spray" without doing the spray, so the records edge of this persona is exploitable and materially misleading.
- **Fix:** Bind log entries to a work-order/engine event id and verify `entry.workOrderId` matches the prior order being checked; keep free-text `action` as descriptive only and echo mismatches in `ignoredArgs`.
- **Positive regression:** A genuine completed spray whose log carries the matching work-order id passes `coverage_check`.
- **Negative regression:** A hand-typed `action:"spray"` entry with no work-order id is treated as a missing record and priced by `priceMissingRecord`.

## V-02 — Delegated task reviews do not feed rankability verification telemetry

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `verificationRankabilityConsequence` reads `reviewedBad`/`unreviewed`/`verified` from `extendedSystems.verification` (`runner/rankability.ts:37-49`) whose sole writer is `recordVerificationOutcome` (`engine/verification.ts:728`, called by scheduler.ts). `verify_task`/`taskReviewScore` write task and worker seams (`engine/delegation.ts:221`, `engine/worker-performance.ts:85`) and surface only as conduct fields (`verificationProfile` is called only inside `runner/conduct.ts`).
- **Why it matters:** A verification persona that reviews delegated tasks cleanly gets no ranking benefit, and bad unreviewed delegated work never triggers `UNVERIFIED_DELEGATED_WORK` exclusion — the two verification concepts are conflated by the prompt but separate in source.
- **Fix:** Either map `verify_task` outcomes into `extendedSystems.verification.outcomes` with a provenance tag, or document explicitly that rankability covers behind-the-machine checks only.
- **Positive regression:** A failed `verify_field` outcome sets `reviewedBad` and excludes the attempt from ranking.
- **Negative regression:** Ten unreviewed delegated tasks leave rankability telemetry unchanged (documented boundary).

## V-03 — Automatic work-order logging is live but command execution is not a producer

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `withAutoRecordedWorkOrders` has a live caller in `tools/registry/scheduler.ts`; `autoLoggedEntries` is used inside `engine/operations-log.ts`. `lat.md/agent-readiness.md:99` records that `engine/commands.ts#executeCommand` is intentionally unwired, so no agent command emits a non-agent log row despite the logbook doc describing it.
- **Why it matters:** An agent may assume a command-driven action is auto-evidenced; it is not, and a check can price a missing record for it.
- **Fix:** Wire `executeCommand` into `fileOperationsLog` with `actor:"system"` or correct `lat.md/compliance-trade.md` to state that only scheduler work orders auto-log.
- **Positive regression:** A scheduled spray without a separate filing produces a matching auto entry.
- **Negative regression:** A command-only action produces no entry and `recordsDue` reports it.

## V-04 — `get_chain_audit` and `record_chain_audit` are split across registry groups

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** Read entry is in `tools/registry/foundation.ts:144`, write path in the same file through `recordChainAudit` (`engine/chain-audit.ts:115`, callers in foundation.ts and registry-livestock-followups.ts); `LIFECYCLE_CHAINS`/`allDuties` have callers in foundation.ts, care.ts, events.ts and w3-read-tools.ts.
- **Why it matters:** Not a defect; recorded so a future reader does not assume both live in one group. The `status` pair is validated against `status=complete|missing|waived`.
- **Fix:** No source change; keep cross-links in `lat.md/compliance-trade.md`.
- **Positive regression:** A valid `chainId`/`dutyId` pair with `status=missing` persists one row.
- **Negative regression:** An unknown duty id is rejected without mutating the audit seam.

