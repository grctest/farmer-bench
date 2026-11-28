# Stage 5: Booking, lead time and capacity

Re-audit of the union_rep against current source for stage 5 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `manage_consultation` (order 92.6, domain observe, M/A/E; request/status/cancel/apply_advice/resolve_second_opinion) and `consult_union_rep` (order 92.65, observe, M/A/E); alias `request_consultation` → `manage_consultation`. |
| Exported schema | `registry/consultation.ts:313-324` now has a hand-written closed `inputSchema` for `consult_union_rep` admitting brief/question/requestKey/key/letterId with `anyOf` required brief|question (FIXED H-1). `validateToolArgs` uses the broad `validationInputSchema`; `exportToolSchemas` publishes the closed schema. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `manage_consultation` request → `requestConsultation`; `consult_union_rep` → `requestConsultation(state,'union_rep','labour',brief,clock,requestKey)` (`registry/consultation.ts:327-358`); `pay_payroll` → `unionRepLabourBlock` (`labor-payroll.ts:51`). |
| Engine mutation | `consultation.ts#requestConsultation` appends a `ConsultationRecord` (fee 5,000c) and posts a balanced professional_fees/cash entry; dedup by `requestKey` (:345-355) and by identical brief within `DUPLICATE_BRIEF_WINDOW_DAYS` using `>= 0` (:356-368) — same-day double-book now rejected (FIXED H-2). |
| Scheduler / Night caller | `consultation.ts#advanceConsultationNight` resolves due replies on the consult reliability stream from the Night finance system. |
| Persisted state / invariants | `extendedSystems.consultations.requests`; caps MAX_CONSULTATIONS=24 and MAX_CONSULTS_PER_SPECIALIST=6/year; `assertConsultationState` reached from `assertStateInvariants`. |
| Observation / alert | `consultationAlerts` (pending/ready/expired, deadlineDay=arrivalDay) folded into observation; `CONSULT_REPLY_READY` notice; `manage_consultation status` publishes fee/lag/accuracy/bias and expiry. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | consultation.ts#SPECIALISTS#SPECIALIST_TOPICS#requestConsultation#advanceConsultationNight#unionRepLabourAdvice#unionRepLabourBlock; tools/registry/consultation.ts#consultationToolEntries; tools/registry/letters.ts#letterDispatcher; tools/registry/labor-payroll.ts#pay_payroll |

## Stage-specific reality

Two entry paths (`manage_consultation request`, `consult_union_rep`) now both pass a requestKey; the routed letter supplies letterId as that key, so one grievance books once. Routing still bypasses the registered tool (M-2).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| union_rep identity and fee/lag/accuracy/bias live | `consultation.ts#SPECIALISTS` | source-verified | full |
| One registry entry per name; closed schema admits handler args | `registry/consultation.ts#consultationToolEntries:313-324; registry.ts#exportToolSchemas` | source-verified | full — H-1 fixed |
| Advice changes a real wage/condition term | `consultation.ts#unionRepLabourBlock; labor-payroll.ts#pay_payroll:51` | source-verified | partial — M-1 |
| Single-night lag and same-day dedup | `consultation.ts#requestConsultation:345-368; #advanceConsultationNight` | source-verified | full — H-2 fixed |
| Routed letter invokes the registered tool | `registry/letters.ts#letterDispatcher:49-59` | source-verified | partial — M-2 |
| Legacy reply staleness is bounded | `consultation.ts#unionRepLabourAdvice:1088-1091` | source-verified | partial — L-1 |
| Fee posts once and is counted in NAV/scoring | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |
| Standing-neutral by construction | `reputation.ts#COUNTERPARTY` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | partial |

## Findings

- **M-2 (Medium)** — Routed union_notice invokes the engine directly, not the registered consult_union_rep tool

## Stage verdict

Two entry paths can share a requestKey, but routing calls the engine directly (M-2).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.
