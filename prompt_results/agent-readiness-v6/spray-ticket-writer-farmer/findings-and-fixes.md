# Findings and fixes — the spray-ticket writer farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Every status is **source-verified** against current `src/farmbench`; no runtime probe was executed.

## T-01 — Blank and vague tickets receive the same booking path as complete tickets

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `createSprayWorkOrder` comment: "T10 spray ticket (all optional): blank tickets book and run untouched" (`tools/registry-work-orders.ts:1524-1526`); `extractSprayTicketFields` returns an error only for malformed values (`engine/spray-ticket-terms.ts:557+`). `sprayTicketCompleteness` grades fields (`engine/spray-ticket-terms.ts:65`) and is consumed by the drift multiplier/settlement (`:154,337`), but no booking gate requires them.
- **Why it matters:** The ticket perfectionist's edge is documentation; an unpapered job runs identically except for a priced drift multiplier, so there is no enforceable completeness advantage.
- **Fix:** Add a `ticketPolicy` gate: in strict mode require `mapRef`, `bufferM`, `stopRule` and `readBack` before booking, returning `INCOMPLETE_TICKET` with a `spray_field` hint; keep standard behavior for comparability.
- **Positive regression:** A strict-policy spray call with all precision fields books with the 0.5 drift factor.
- **Negative regression:** A blank strict-policy call returns `INCOMPLETE_TICKET` and leaves inventory/cash unchanged.

## T-02 — Stop-breach consequences are discovered at completion rather than before execution

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `weatherForSprayStop` is live in observation (`tools/registry/observability.ts:2556`) and settlement (`engine/crop-operations.ts:863`); `priceSprayStopBreach` is called from `crop-operations.ts:868`. The scheduler carries `stopRule` only as effect data (`engine/scheduler/work-orders.ts:56-58,185`) with no re-evaluation during advance; a queued order is executed by `runScheduler` before completion settlement prices the breach.
- **Why it matters:** An agent cannot reliably stop or rebook mid-pass; the breach is priced after chemical and labour are spent, so "stop discipline" is not an actionable per-phase capability.
- **Fix:** Re-evaluate the ticket cutoff at activation and at each scheduler advance; on breach, pause with `STOP_RULE_BREACHED` and a `resume`/`activate_work_order` hint before consuming more acres.
- **Positive regression:** A wind spike after activation pauses the order with a non-destructive resume path.
- **Negative regression:** The same spike leaves the order running and posts the breach charge only at completion.

## T-03 — Instruction wording is graded but is not the settlement authority

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `scoreSprayTicketInstruction` (`engine/spray-ticket-terms.ts:125`) has no caller outside its module; `sprayTicketDriftMultiplier` calls it internally (`:158`) and is consumed by `crop-operations.ts`. Completeness, not wording, drives the priced factors.
- **Why it matters:** The prompt asks to distinguish completeness from wording quality; the engine deliberately prices the former. A reader claiming wording changes cash would be wrong.
- **Fix:** Document wording as advisory; if wording should matter, feed `scoreSprayTicketInstruction` directly into `sprayTicketDriftMultiplier` with a published weight and provenance tag.
- **Positive regression:** A complete ticket with vague wording still earns the completeness factor (documented behavior).
- **Negative regression:** A caller claiming wording alone changes the drift factor is rejected/echoed in `ignoredArgs`.

## T-04 — Buffer/setup values are caller-supplied and only partially bounded at creation

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `createSprayWorkOrder` bounds `pressurePsi` 15–120, `boomHeightM` 0.3–1.5 and `waterVolumeLPerAc` 20–400 (`tools/registry-work-orders.ts:1527-1548`) and validates `mapRef`/`bufferM`/`stopRule` types, but the buffer consumed by the legal gate is the caller-overridable `legal.bufferM`/`distanceToSensitiveM` (`tools/work-order-planning.ts:400-411,476-481`; `tools/work-order-label-checks.ts:410-411,443-445`).
- **Why it matters:** A stated ticket buffer can differ from the buffer used by the gate, so a "complete" ticket can misrepresent its own legal exposure.
- **Fix:** Derive the legal buffer from neighbour geometry and persist the ticket buffer as advisory only; echo mismatches in `ignoredArgs`/notices.
- **Positive regression:** A complete ticket whose buffer matches state geometry prices the stated factor.
- **Negative regression:** A ticket with a larger stated than derived buffer still fails the state-derived buffer gate.
