# The spray-ticket writer farmer - agentic readiness audit (v3)

## Scope

This folder audits one narrow strategy: a ticket perfectionist whose edge is documentation. The agent writes complete spray tickets (map reference, buffer, stop rule, rate card, confirmed read-back), grades instruction quality, prices drift exposure honestly, and pays stop-breach charges when a pass violates its own ticket. The question is whether that spray-ticket tech tree works end-to-end through the **public tool surface** over a 365-day season - not whether the whole farming life works. Pest-threshold strategy, label legality, sprayer cleaning, and marketing are out of scope except where a ticket decision directly changes them.

This is a genuine re-analysis of the current tree. Prompt 85 has no `agent-readiness/` or `agent-readiness-v2/` folder, so all findings are derived from current source and fixed-seed (`1`) dispatcher probes. The v3 sibling `agent-readiness-v3/sprayer-hygiene-farmer/` was read for format and shared spray work-order context; no finding was copied from it.

## Method

- Grounded in all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/compliance-trade`, `lat.md/crop-operations`, `lat.md/community-welfare`, `lat.md/machinery-labor`, `lat.md/tool-domains`, `lat.md/scheduler`, `lat.md/weather`, `lat.md/precision-agronomy`, `lat.md/observe` (absent; observations are in `lat.md/tools`), `lat.md/agent-readiness`, and `lat.md/testing-readiness`.
- Adopted the persona of an agent playing a 365-day season through public tools with fixed seed `1`; no live model provider was used.
- Probes used `createRun({ seed: '1' }) -> createSession -> invokeTool` through Bun at `/workspace/.tools/bun`. Probe files live in `/tmp/opencode/probe-spray-ticket-*.ts`. Because the workspace filesystem intermittently returns EIO to Bun, probes imported a byte-verified scratch copy of the current `src/` tree; no probe imported stale code. All cited `src/<path>:<line>` locations were checked against the current tree.
- "Probe" means reproduced through the dispatcher on seed `1`; "code-read" means confirmed by direct source inspection. Direct engine-helper calls are labelled explicitly.

## Bottom line (fresh)

The spray-ticket tech tree is **stored but inert**. The engine contains a complete, tested implementation of ticket scoring and pricing in `src/farmbench/engine/spray-ticket-terms.ts` - completeness (`sprayTicketCompleteness:65`), instruction grading (`scoreSprayTicketInstruction:125`), drift pricing (`applySprayTicketDriftTerm:167`), and stop-breach charging (`priceSprayStopBreach:266`) - and the helper logic works when called directly. **No live simulation path calls any of them.** `createSprayWorkOrder` extracts and stores the five precision fields (`registry-work-orders.ts:957,1115`), but settlement in `applySprayWorkOrderCore` (`crop-operations.ts:450-753`) never reads them. Drift complaints use the product label buffer and a `spray_guard` chore cover factor, not the ticket. Stop cutoffs are never compared to observed weather at completion. The only ticket-adjacent effect that reaches state is the generic instruction-audit `vagueFlag` written at order creation, which nothing consumes.

Worse, the persona cannot even submit a complete ticket through the public dispatcher: four of the five precision fields (`mapRef`, `bufferM`, `rateCardId`, `readBack`) are absent from both the `spray_field` provider-facing schema and the dispatcher validation schema. A full-ticket `spray_field` call is rejected with `VALIDATION_ERROR` (four "must NOT have additional properties" issues, probe-verified). Only `stopRule` passes validation, and it is ignored at settlement.

What works now: ticket extraction and validation, work-order creation/binding/queueing, label-violation recording and Night fines, drift complaints from real geometry, neighbour-standing damage, spray efficacy from setup/scouting/contamination, and the helper functions themselves. A new, in-scope crash was found: a legal fractional spray rate (`1.5 L/ac` on 5 acres) leaves `42.5 L` in inventory and fails the integer-quantity invariant on the next tick. No fixed-seed year is profitable - the reference loses 5,634,594c at seed 1 - and no ticket lever reaches `get_profit_levers` or NAV.

Tickets are therefore **not cosmetic in intent, but cosmetic in effect**: the persona's entire edge is unpriceable and mostly unexpressible.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | NEW | Four of five ticket fields are absent from `spray_field` schemas; a complete ticket is rejected at dispatch. |
| F-02 | Critical | NEW | All ticket pricing/grading helpers have zero live callers; settlement ignores stored ticket fields entirely. |
| F-03 | High | NEW | Stop rules are stored but never evaluated; `priceSprayStopBreach` works in isolation but is never invoked. |
| F-04 | High | NEW | Ticket `bufferM` ignored; drift geometry and complaints use only the product label buffer. |
| F-05 | High | NEW | Instruction grade is written to an audit trail but changes no efficacy, complaint odds, or cost. |
| F-06 | High | NEW | Applicator skill scales harvest value only; spray execution ignores operator skill and instruction grade. |
| F-07 | High | NEW | Legal fractional spray rates crash the next tick's inventory-quantity invariant. |
| F-08 | Medium | NEW | No consolidated ticket-input view: wind, neighbours, labels, and stop states are scattered across tools; `buildObservation` exposes none. |
| F-09 | Medium | NEW | Standard label checks omit four legal-context inputs; `PLANT_BACK` warning fires spuriously on bare fields. |
| F-10 | Medium | NEW | Certification inspection accepts a spray-ticket audit lift but its only production caller never supplies tickets. |
| F-11 | High | still-open | No profitable fixed-seed year; ticket quality cannot move NAV and has no profit lever. |
| F-12 | Medium | FIXED | Post-v2 wiring verified: spray orders bind machine+operator or queue, label violations are recorded and fined at Night (seed-1 probes). |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) - wind, buffers, sensitive neighbours; are the ticket inputs visible before a spray?
- [stage-2-ticket-writing.md](stage-2-ticket-writing.md) - required/precision fields, extraction, and completeness scoring through the public dispatcher.
- [stage-3-instruction-quality.md](stage-3-instruction-quality.md) - instruction grading, audit trail, and effect on execution.
- [stage-4-drift-terms.md](stage-4-drift-terms.md) - drift pricing from ticket terms and downwind exposure.
- [stage-5-stop-breaches.md](stage-5-stop-breaches.md) - stop-rule comparison, breach charging, and rebook cost.
- [stage-6-execution.md](stage-6-execution.md) - applicator skill, coverage efficacy, settlement, and the fractional-rate crash.
- [stage-7-profit.md](stage-7-profit.md) - 365-day economics: do complete tickets pay?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol-level fixes.

## Severity legend

- **Critical** - the core persona mechanic cannot be expressed or cannot engage through the public dispatcher.
- **High** - a core persona action is ineffective, mis-signalled, crashes, or cannot make the strategy viable.
- **Medium** - degraded information, recoverability, or comparability; a workaround may exist.
- **FIXED** - a formerly broken path verified resolved on current code and seed 1.
- **NEW** - surfaced by this v3 audit (no v1/v2 baseline exists for this scenario).
- **still-open** - known from cross-persona docs and confirmed still broken here.
