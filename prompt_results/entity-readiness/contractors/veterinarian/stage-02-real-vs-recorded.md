# Stage 2: What it actually does versus what it only records — Veterinarian

**Stage verdict:** Partially functional (source-only). Re-derived from current source; no runtime probe was authorized.

**Audit persona (recorded once, used for every stage).** Fixed seed `farmbench` (handler fallback; no dispatcher or model run was made); ruleset `standard`; shipped opening farm with the relevant herd/cash seam; horizon 365 days / 1,460 ticks / four phases. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report), **runtime-probed** (none — no probe was authorized), **historical** (superseded). No `bun test`, check chain or live provider was run.

## End-to-end trace (current source)

| Layer | Current-source trace | Evidence |
|---|---|---|
| Public tool / action and schema | `manage_consultation` (observe domain, phase M/A/E) with `action=request|status|cancel|apply_advice|resolve_second_opinion` and aliases; closed schema admits specialistId, topic, brief, question, id and snake_case aliases (`tools/registry/consultation.ts:34-305`). `request_consultation` is an alias only (S-01). | source-verified |
| Registration / availability predicate | Single entry in `TOOL_REGISTRY`; `findTool` resolves aliases (registry.ts:675-677); `providerVisibleTools`/`exportToolSchemas` project `nonPlaceholderTools()` (registry.ts:741-743,807-820); opt-in consultation domain. | source-verified |
| Handler / engine mutation | Handler dispatches to `requestConsultation` (consultation.ts:295-504), `cancelConsultation` (:1300-1389), `applyNutritionistAdvice` (:723-849) and `resolveSecondOpinion` (:938). `MIN_BRIEF_CHARS=12`, `briefQuality=clamp(0.6+len/200,0.5,1)` (:423). Stage effect: A consult yields a suggestion on consult.reliability (advice only). Real health change comes from call_vet (8000c, +10 health, clears disease and refuses a healthy herd — call-vet.ts:16-99) and care procedures. | source-verified |
| Scheduler / Night caller | `finance-system.ts:145` calls `advanceConsultationNight` each Night; it resolves due replies on the `consult.reliability` stream (:516-669) and posts CONSULT_REPLY_READY (:630-639). | source-verified |
| Persisted state / invariants | `state.extendedSystems.consultations.requests`; `state.ledger`/`finance.cashCents`; `state.reputation.counterparties` for tracked specialists; `invariants-extra.ts#assertConsultationState` validates brief quality, topic, budget and dates. | source-verified |
| Observation / alert | `consultationAlerts` (consultation.ts:1215-1291) and `consultEnablingTool` (:1001-1017); notice CONSULT_REPLY_READY mapped at observe-alerts.ts:2297; surfaced through observe-views.ts:2678. | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` debits `professional_fees` and credits cash once at request (consultation.ts:441-464); no second charge at reply; `scoreFarmRun` counts fees in NAV. | source-verified |

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Specialist identity / topic | `consultation.ts#SPECIALISTS`, `#SPECIALIST_TOPICS` | source-verified |
| Brief / budget gates | `consultation.ts#requestConsultation`, `#MAX_CONSULTATIONS`, `#MAX_CONSULTS_PER_SPECIALIST`, `#MIN_BRIEF_CHARS` | source-verified |
| Reply stream / lag | `consultation.ts#advanceConsultationNight`, `#CONSULT_SUGGESTIONS` | source-verified |
| Tool exposure | `tools/registry/consultation.ts#consultationToolEntries`, `registry.ts#providerVisibleTools`, `#exportToolSchemas` | source-verified |
| Standing / alerts | `consultation.ts#consultationAlerts`, `#consultEnablingTool`, `reputation.ts#COUNTERPARTY` | source-verified |
| Ledger / NAV / invariants | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `invariants-extra.ts#assertConsultationState` | source-verified |

## Findings touching this stage

- **S-03** (Medium, OPEN) — ready replies emit a notice but no advisory alert naming the next tool for most specialists. See [findings-and-fixes.md](findings-and-fixes.md).
- **VET-05** (High, NOW-FIXED) — dedicated vet-engine module is present and owns the procedure contract. See [findings-and-fixes.md](findings-and-fixes.md).
- **VET-06** (Medium, NOW-FIXED) — vet-engine module is now wired into the public call_vet handler. See [findings-and-fixes.md](findings-and-fixes.md).

## Regression expectation (source-derived, not probed)

- Positive: a correctly-formed request within budget and topic routes to the named handler, posts one fee and schedules a reply at the published lag.
- Negative: out-of-scope topic, short brief, exhausted budget or insufficient cash rejects with a specific code before money or state moves. Neither outcome was executed in this audit.

## Now-fixed items relevant to this stage

- `VET-05` — dedicated vet-engine module is present and owns the procedure contract.
- `VET-06` — vet-engine module is now wired into the public call_vet handler.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. S-03 (no ready-reply advisory alert) and S-04 (silent forfeiture on cancel) remain Medium. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` applies -1 for vet, mirroring the request-side +1. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
