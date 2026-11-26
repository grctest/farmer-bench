# Stage 11 — Observation and the next enabling tool

**Verdict: partially functional.** The `CONSULT_REPLY_READY` notice and a pending/ready alert exist and reach `buildObservation`, and the suggestion is drawn from the closed five-item set with conflict → `seek_second_opinion`. But the alert omits reply day, budget used, brief quality, conflict flag and a concrete next tool; and for the agronomist the concrete tool that *is* named (`manage_consultation` on the spray block) only reproduces the lockout.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `CONSULT_REPLY_READY` notice posted on resolution | `src/farmbench/engine/consultation.ts:333-343` (`:340` code) | source-verified | Observable | Pass |
| Notice published in observation | `src/farmbench/engine/observe-views.ts:2212-2237,2435` (capped notice list) | source-verified | Observable | Pass |
| `consultationAlerts` feeds `buildObservation` | `observe-views.ts:49` (import), `:2147` (spread) | source-verified | Observable | Pass |
| Pending consult alert disclosed | `consultation.ts:348-369` (`Consult requested`/`reply pending`) | source-verified | Observable | Pass |
| Suggestion in closed set | `consultation.ts:111-119,318-322`; invariant `invariants-extra.ts:1033-1036` | source-verified | Observable | Pass |
| Low confidence/conflict drives `seek_second_opinion` | `consultation.ts:320-321` | source-verified | Observable | Pass |
| Alert names reply day, budget used, brief quality, conflict flag | `consultation.ts:354-368` returns only id/kind/message/severity | source-verified | Observable | Fail (AGRO-005) |
| Observation names concrete next tool | `observe-views.ts:2164-2175` infers `enablingTool` from `enablingTool`/`requires`/`call X`; consult alert has none | source-verified | Observable | Fail (AGRO-004/005) |
| `status` tool exposes conflict/arrival but not budget/quality | `tools/registry/consultation.ts:70-80` | source-verified | Observable | Partial |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'status'` returns `arrivalDay`, `confidence`, `suggestion`, `conflictOfInterest` (`tools/registry/consultation.ts:64-83`); schema as stage 1.
- **Registration / availability predicate.** Single `observe` entry phase `M/A/E` (`tools/registry/consultation.ts:21-24`).
- **Handler.** `status` is read-only (`tools/registry/consultation.ts:64-83`).
- **Engine mutation.** `advanceConsultationNight` appends the notice (`consultation.ts:331-344`); no crop mutation.
- **Scheduler / Night caller.** `finance-system.ts:139` Night; notice day/phase from `clock` (`consultation.ts:337-339`).
- **Persisted state + invariants.** Notice id `NOTICE-CONSULT-${request.id}` is unique because request ids are unique (`consultation.ts:234,336`); seam validated `invariants-extra.ts:1006-1044`.
- **Observation / alert.** Alerts merged at `observe-views.ts:2147`, sorted/prioritised `:2176-2179`, `enablingTool` inferred `:2164-2175`; notices capped `:2212-2237`; `Observation` assembled `:2435-2436`.
- **Ledger / NAV settlement.** No settlement in observation stage.
- **Exact source symbols / evidence class.** All `source-verified`; "buildObservation publishes labelled opportunities and deadlines" is `committed-artifact` (`lat.md/agent-readiness.md:13`, `lat.md/tools.md:21-24`).
- **Named cross-checks.** `consultationAlerts` `consultation.ts:348`, `CONSULT_REPLY_READY` `:340`, `buildObservation` `observe.ts`/`observe-views.ts:2147`.

## Gaps carried forward

- AGRO-005 (Medium): rich fields and concrete enabling tool absent from alerts.
- AGRO-004 (Medium): no next-tool map for `treat`/`change_plan`/`investigate`.
- AGRO-001 (Critical): the only named enabling tool leads back to the lockout.
