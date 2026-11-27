# Stage 2 — What it actually does versus what it only records

**Verdict: partially functional.** A consultation yields a bounded, noisy suggestion on `consult.reliability` and does **not** spray, fertilize or change crop state — the fee alone changes no crop/pest state. However the only machine consumer of the reply is a spray *block* (AGRO-001), not a treatment, and conflict-driven advice is indistinguishable from an executed action only in the sense that no action is executed.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Reply produced on isolated `consult.reliability` stream | `src/farmbench/engine/consultation.ts:300-306` (`uniform(seed,'consult.reliability',...)`) | source-verified | Executed | Pass |
| Suggestion from closed bounded set | `consultation.ts:111-119` (`CONSULT_SUGGESTIONS`), `:318-322` | source-verified | Effective | Pass |
| Reply never publishes hidden farm truth | `consultation.ts:277-280` (doc), `:307-323` (only brief/confidence/suggestion used) | source-verified | Effective | Pass |
| Consultation does not spray/fertilize/change crop | `consultation.ts:282-345` writes only `ConsultationRecord` fields + a notice | source-verified | Effective | Pass |
| Fee alone does not change crop or pest state | `consultation.ts:246-272` posts ledger + updates `finance.cashCents` only | source-verified | Effective | Pass |
| No hidden caller turns advice into free treatment | caller search: only `field-work-resistance.ts:127-154` reads resolved suggestions; it gates, does not mutate (`field-work.ts:126-135`) | source-verified | Executed | Pass |
| Conflict-driven advice distinguishable from executed action | conflict → `'seek_second_opinion'` (`consultation.ts:320-321`); no action executed; flag persisted (`:244`) | source-verified | Effective | Pass |
| Real effect comes from farmer's subsequent tool | `spray_field` `field-work.ts:117-137`, `fertilise_field` `:349`, `record_crop_plan` `:1209` are separate tools | source-verified | Effective | Pass (but only spray is gated: AGRO-004) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'status'` (read) and `action:'request'` (book); schema as stage 1 (`tools/registry/consultation.ts:21-30`; `tools/registry.ts:243-256,586-645`). No `advice → action` tool exists.
- **Registration / availability predicate.** Single registration, phase `M/A/E`, no prereq (`tools/registry/consultation.ts:17-24`; `tools/registry.ts:498-517`).
- **Handler.** `request` → `requestConsultation` (`tools/registry/consultation.ts:39-45`); `status` maps the stored record including `suggestion`/`conflictOfInterest` (`:64-83`).
- **Engine mutation.** `advanceConsultationNight` mutates only `consultation seam` records + `notices` (`consultation.ts:331-344`). No `fields`, `workOrders`, `inventory`, or `pests` write anywhere in the file.
- **Scheduler / Night caller.** `advanceConsultationNight(next, ctx.clock, ctx.seed)` in `src/farmbench/engine/finance-system.ts:139`, run only when `clock.phase === 'night'` (`:94-98`).
- **Persisted state + invariants.** Records persist in `extendedSystems.consultations.requests` (`consultation.ts:138-148,172-180`); validated by `assertConsultationState` (`invariants-extra.ts:1006-1044`) via `assertStateInvariants` (`invariants.ts:133`).
- **Observation / alert.** `consultationAlerts` (`consultation.ts:348-369`) → `observe-views.ts:2147`; `CONSULT_REPLY_READY` notice (`consultation.ts:336-342`) → capped notices (`observe-views.ts:2212-2237`); `status` tool echoes suggestion/conflict.
- **Ledger / NAV settlement.** Fee posted once at request (`consultation.ts:246-262`); no second posting when the reply arrives (`advanceConsultationNight` never calls `postLedgerEntry`).
- **Exact source symbols / evidence class.** All `source-verified`; "Replies never publish hidden farm truth" is also a `committed-artifact` statement (`lat.md/information-programs.md:53-55`).
- **Named cross-checks.** `requestConsultation` `consultation.ts:183`, `advanceConsultationNight` `:282`, `CONSULT_SUGGESTIONS` `:111`, `sprayThresholdBlock` `field-work-resistance.ts:90`.

## Gaps carried forward

- AGRO-001 (Critical): the reply's only effect is a permanent `spray_field` block.
- AGRO-003 (High): the reliability model never changes the emitted suggestion for a conflicted specialist.
- AGRO-004 (Medium): no `treat`/`change_plan`/`investigate` enabling-tool mapping.
