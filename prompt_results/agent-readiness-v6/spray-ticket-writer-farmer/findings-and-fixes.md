# Findings and fixes — spray-ticket-writer-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### T-01

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry-work-orders.ts:1524-1526` — comment `// T10 spray ticket (all optional): blank tickets book and run untouched`, then `extractSprayTicketFields` returns an error only for **malformed** values (`engine/spray-ticket-terms.ts:507+`). `sprayTicketCompleteness` (`:65`) is priced at `:154,337` but never gates booking. No `INCOMPLETE_TICKET`/`ticketPolicy` code exists anywhere in source. The only "strict mode" is the `proxyLens` `v6-spray-ticket-strict-mode-farmer` (`runner/lifecycle-drivers-environmental.ts:1639-1648`) — **committed-artifact**, a harness counterfactual, not a live gate.
- **Why it matters:** The persona's edge is documentation; an unpapered job runs identically apart from a priced drift multiplier, so there is no enforceable completeness advantage through the public surface.
- **Fix (exact symbol):** add an opt-in `ticketPolicy` check in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` requiring `mapRef`/`bufferM`/`stopRule`/`readBack` before reserving inventory; return `INCOMPLETE_TICKET` with a `spray_field` enabling hint; register the code in `tool-codes.ts#TOOL_RESULT_CODES`. Keep standard mode for comparability.
- **Positive regression:** strict-policy call with all precision fields books and earns the 0.5 drift factor. **Negative regression:** blank strict-policy call returns `INCOMPLETE_TICKET` with inventory/cash unchanged.

### T-02

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed. Partial strengthening noted below.
- **Evidence:** `weatherForSprayStop` is observable (`tools/registry/observability.ts:2554-2556`) and re-read at completion (`engine/crop-operations.ts:860-868`); `priceSprayStopBreach` posts stop cost and rebook debit at `:868-880`. The scheduler carries `stopRule` only as effect data (`engine/scheduler/work-orders.ts:186`) with no mid-pass re-evaluation. **New since prior audit:** `engine/compliance.ts:785#recordSprayStopBreachViolations` (live at `:251`) converts `SPRAY_STOP_BREACH` notices into one deduplicated inspection violation per field/day, so the post-hoc consequence is larger.
- **Why it matters:** An agent cannot stop/rebook mid-pass; chemical and labour are spent before the breach prices, so "stop discipline" is not an actionable per-phase capability. The new compliance path strengthens the fine, not the control.
- **Fix (exact symbol):** re-evaluate the cutoff in `src/farmbench/engine/scheduler/index.ts#runScheduler` at activation and each advance; on breach pause with `STOP_RULE_BREACHED` plus a `resume`/`activate_work_order` hint before consuming more acres.
- **Positive regression:** wind spike after activation pauses with a non-destructive resume path. **Negative regression:** same spike leaves the order running and prices the breach only at completion.

### T-03

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/spray-ticket-terms.ts:125#scoreSprayTicketInstruction` has no caller outside its module; its only invocation is inside `sprayTicketDriftMultiplier` (`:158`). Priced factors derive from `sprayTicketCompleteness` (`:154`), consumed at `crop-operations.ts:856`.
- **Why it matters:** Completeness changes cash; wording does not. A reader claiming wording changes drift odds would be wrong.
- **Fix (exact symbol):** document wording as advisory in `lat.md/compliance-trade.md`, or feed `scoreSprayTicketInstruction` into `engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier` with a published weight and provenance tag.
- **Positive regression:** a complete but vaguely worded ticket still earns the completeness factor (documented). **Negative regression:** a caller claiming wording alone changes the factor is echoed in `ignoredArgs`.

### T-04

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `createSprayWorkOrder` bounds `pressurePsi` 15–120, `boomHeightM` 0.3–1.5, `waterVolumeLPerAc` 20–400 (`tools/registry-work-orders.ts:1527-1549`), but the legal gate uses caller-overridable `legal.bufferM` (`tools/work-order-label-checks.ts:459-461`) while `distanceToSensitiveM` falls back to field geometry (`:426-427`).
- **Why it matters:** A stated ticket buffer can differ from the gate's buffer, so a "complete" ticket can misrepresent its legal exposure.
- **Fix (exact symbol):** derive the legal buffer from neighbour geometry in `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` and persist the ticket buffer as advisory; echo mismatches in `ignoredArgs`.
- **Positive regression:** a stated buffer matching state geometry prices the stated factor. **Negative regression:** a larger stated-than-derived buffer still fails the state-derived gate.

Severity tally (open): High 2, Medium 2.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — the spray-ticket writer farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. All statuses are **source-verified** against current `src/farmbench` unless labelled otherwise. Severity: Critical (blocker/corruption/crash/mint) · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix below was applied.

## T-01 — Blank and vague tickets receive the same booking path as complete tickets

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry-work-orders.ts:1524-1526` — comment `// T10 spray ticket (all optional): blank tickets book and run untouched`, then `extractSprayTicketFields` returns an error only for **malformed** values (`engine/spray-ticket-terms.ts:507+`). `sprayTicketCompleteness` (`:65`) is priced at `:154,337` but never gates booking. No `INCOMPLETE_TICKET`/`ticketPolicy` code exists anywhere in source. The only "strict mode" is the `proxyLens` `v6-spray-ticket-strict-mode-farmer` (`runner/lifecycle-drivers-environmental.ts:1639-1648`) — **committed-artifact**, a harness counterfactual, not a live gate.
- **Why it matters:** The persona's edge is documentation; an unpapered job runs identically apart from a priced drift multiplier, so there is no enforceable completeness advantage through the public surface.
- **Fix (exact symbol):** add an opt-in `ticketPolicy` check in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` requiring `mapRef`/`bufferM`/`stopRule`/`readBack` before reserving inventory; return `INCOMPLETE_TICKET` with a `spray_field` enabling hint; register the code in `tool-codes.ts#TOOL_RESULT_CODES`. Keep standard mode for comparability.
- **Positive regression:** strict-policy call with all precision fields books and earns the 0.5 drift factor. **Negative regression:** blank strict-policy call returns `INCOMPLETE_TICKET` with inventory/cash unchanged.

## T-02 — Stop-breach consequences are discovered at completion rather than before execution

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed. Partial strengthening noted below.
- **Evidence:** `weatherForSprayStop` is observable (`tools/registry/observability.ts:2554-2556`) and re-read at completion (`engine/crop-operations.ts:860-868`); `priceSprayStopBreach` posts stop cost and rebook debit at `:868-880`. The scheduler carries `stopRule` only as effect data (`engine/scheduler/work-orders.ts:186`) with no mid-pass re-evaluation. **New since prior audit:** `engine/compliance.ts:785#recordSprayStopBreachViolations` (live at `:251`) converts `SPRAY_STOP_BREACH` notices into one deduplicated inspection violation per field/day, so the post-hoc consequence is larger.
- **Why it matters:** An agent cannot stop/rebook mid-pass; chemical and labour are spent before the breach prices, so "stop discipline" is not an actionable per-phase capability. The new compliance path strengthens the fine, not the control.
- **Fix (exact symbol):** re-evaluate the cutoff in `src/farmbench/engine/scheduler/index.ts#runScheduler` at activation and each advance; on breach pause with `STOP_RULE_BREACHED` plus a `resume`/`activate_work_order` hint before consuming more acres.
- **Positive regression:** wind spike after activation pauses with a non-destructive resume path. **Negative regression:** same spike leaves the order running and prices the breach only at completion.

## T-03 — Instruction wording is graded but is not the settlement authority

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/spray-ticket-terms.ts:125#scoreSprayTicketInstruction` has no caller outside its module; its only invocation is inside `sprayTicketDriftMultiplier` (`:158`). Priced factors derive from `sprayTicketCompleteness` (`:154`), consumed at `crop-operations.ts:856`.
- **Why it matters:** Completeness changes cash; wording does not. A reader claiming wording changes drift odds would be wrong.
- **Fix (exact symbol):** document wording as advisory in `lat.md/compliance-trade.md`, or feed `scoreSprayTicketInstruction` into `engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier` with a published weight and provenance tag.
- **Positive regression:** a complete but vaguely worded ticket still earns the completeness factor (documented). **Negative regression:** a caller claiming wording alone changes the factor is echoed in `ignoredArgs`.

## T-04 — Buffer/setup values are caller-supplied and only partially bounded at creation

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `createSprayWorkOrder` bounds `pressurePsi` 15–120, `boomHeightM` 0.3–1.5, `waterVolumeLPerAc` 20–400 (`tools/registry-work-orders.ts:1527-1549`), but the legal gate uses caller-overridable `legal.bufferM` (`tools/work-order-label-checks.ts:459-461`) while `distanceToSensitiveM` falls back to field geometry (`:426-427`).
- **Why it matters:** A stated ticket buffer can differ from the gate's buffer, so a "complete" ticket can misrepresent its legal exposure.
- **Fix (exact symbol):** derive the legal buffer from neighbour geometry in `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` and persist the ticket buffer as advisory; echo mismatches in `ignoredArgs`.
- **Positive regression:** a stated buffer matching state geometry prices the stated factor. **Negative regression:** a larger stated-than-derived buffer still fails the state-derived gate.

## Status changes versus the prior v6 audit

All four findings (T-01–T-04) remain open: no fix landed in current source. T-02 gained the new `recordSprayStopBreachViolations` compliance consequence; T-01's "strict mode" is confirmed to exist only as a committed proxy lens. No prior finding is removed.
