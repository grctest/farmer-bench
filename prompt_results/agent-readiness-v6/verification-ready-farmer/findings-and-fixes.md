# Findings and fixes — the verification-ready farmer

Severity: **Critical** · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Statuses are **source-verified** against current `src/farmbench`; no runtime probe was executed.

## V-01 — Agent-filed log strings can satisfy verification record checks

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `file_log_entry` forwards caller `action`/`actor`/`target` into `fileOperationsLog` (`tools/registry/records.ts:20-50`); `loggedActionsFor` returns the raw `action` strings (`engine/operations-log.ts:160-163`); `evaluateVerificationCheck` fails a missing record only when `!loggedActions.includes(requiredRecord)` (`engine/verification.ts:285-287`), and the state-derived path builds `loggedActions` from the same log (`:232,271`).
- **Why it matters:** An inspection can be passed by filing an entry named "spray" without doing the spray, so the records edge is exploitable and materially misleading.
- **Fix:** Bind log entries to a work-order/engine event id and verify `entry.workOrderId` matches the prior order being checked; keep free-text `action` descriptive only and echo mismatches in `ignoredArgs`.
- **Positive regression:** A genuine completed spray whose log carries the matching work-order id passes `coverage_check`.
- **Negative regression:** A hand-typed `action:"spray"` entry with no work-order id is treated as a missing record and priced by `priceMissingRecord`.

## V-02 — Delegated task reviews do not feed rankability verification telemetry

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `verificationRankabilityConsequence` reads `reviewedBad`/`unreviewed`/`verified` from `extendedSystems.verification` (`runner/rankability.ts:37-49`), whose sole writer is `recordVerificationOutcome` (`engine/verification.ts`, called by scheduler/verify tools). `verify_task`/`taskReviewScore` write task/worker seams and surface only as conduct fields (`runner/conduct.ts:326-337,492`).
- **Why it matters:** A verification persona that reviews delegated tasks cleanly gets no ranking benefit, and bad unreviewed delegated work never triggers exclusion — the prompt conflates two separate verification concepts.
- **Fix:** Map `verify_task` outcomes into `extendedSystems.verification.outcomes` with a provenance tag, or document explicitly that rankability covers behind-the-machine checks only.
- **Positive regression:** A failed `verify_field` outcome sets `reviewedBad` and excludes the attempt from ranking.
- **Negative regression:** Ten unreviewed delegated tasks leave rankability telemetry unchanged (documented boundary).

## V-03 — Command execution is not a live log-row producer (partially closed)

- **Severity:** Medium
- **Status:** Partially closed in source — **source-verified**; runtime not re-probed.
- **Evidence:** `executeCommand` now appends an operations-log row with `actor:"owner"`, `filedByAgent:false` and an optional `workOrderId` (`engine/commands.ts:83-99`), but the file carries `@intentional-unwired` and a full source scan finds no caller of `executeCommand`. Machine-filed records still come from `operations-log.ts#recordCompletedWorkOrder` (`tools/registry/scheduler.ts` caller) and the `file_log_entry` tool.
- **Why it matters:** An agent may assume a command-driven action is auto-evidenced; no live caller exists, so no agent command emits a non-agent log row despite the logbook doc. The code path is now correct if it is ever wired.
- **Fix:** Either wire `executeCommand` from a public command tool or correct `lat.md/compliance-trade.md` to state that only scheduler work orders auto-log; the append logic itself no longer needs changing.
- **Positive regression:** A scheduled spray without a separate filing produces a matching auto entry.
- **Negative regression:** A command-only action produces no entry and `recordsDue` reports it.

## V-04 — Chain-audit read and write are split across helpers in one registry group

- **Severity:** Low
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** Read entry and write path are both in `tools/registry/foundation.ts`, calling `chainAuditReport`/`recordChainAudit` (`engine/chain-audit.ts:105,115`); `LIFECYCLE_CHAINS`/`allDuties` have callers in foundation.ts, care.ts, events.ts and w3-read-tools.ts.
- **Why it matters:** Not a defect; recorded so a future reader does not assume read and write live in a single helper. The `status` pair is validated against `complete|missing|waived`.
- **Fix:** No source change; keep cross-links in `lat.md/compliance-trade.md`.
- **Positive regression:** A valid `chainId`/`dutyId` pair with `status=missing` persists one row.
- **Negative regression:** An unknown duty id is rejected without mutating the audit seam.
