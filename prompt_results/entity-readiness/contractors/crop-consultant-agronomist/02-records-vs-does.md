# Stage 2 — What it actually does versus what it only records

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

A paid agronomist consultation records a request, charges 15,000¢, and (three
days later at Night) writes a bounded `suggestion`/`confidence` onto the
`consultation` record. It never mutates a field, crop stand, pest pressure or
inventory. The corresponding real effect must come from a separate, separately
gated tool the agent chooses to call afterwards.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler and engine mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Booking writes only a record | `manage_consultation action=request` (or `request_consultation`) | `consultationToolEntries` order 92.6; alias 92.61 | `requestConsultation` builds a `ConsultationRecord` (no `fields`, `cropStand`, `pests` or `market` write in `consultation.ts`; the only other state write is the nutrition-locked herd ration in `applyNutritionistAdvice`) and posts the fee | `extendedSystems.consultations.requests`; `assertConsultationState` bounds/caps it | pending alert + `status` row | one debit `professional_fees` / credit `cash` | `engine/consultation.ts#requestConsultation`, `#ConsultationRecord`; `tools/registry/consultation.ts#consultationToolEntries` | source-verified |
| Reply is advisory only | `advanceConsultationNight` (Night caller only) | `finance-system.ts` Night system step (line 182) called by `runTick` | Sets `confidence`, `suggestion`, `conflictNoted` on the record; no crop write | `suggestion` must be in `CONSULT_SUGGESTIONS`; `confidence` in 0..1 (invariant) | `CONSULT_REPLY_READY` notice; `consult:<id>:advice` alert on next observation | no posting at reply | `engine/consultation.ts#advanceConsultationNight`, `#CONSULT_SUGGESTIONS`; `engine/finance-system.ts` (Night chain); `engine/tick.ts#runTick` | source-verified |
| No hidden free treatment | n/a | no caller invokes `spray_field`/`fertilise_field`/`record_crop_plan` from `consultation.ts` | `grep` of `consultation.ts` finds no `fields:`/`cropStand`/`inventory` write; the only advice-driven state write is nutritionist-only `applyNutritionistAdvice` (rejects a crop record) | `applyNutritionistAdvice` filters `specialistId === 'nutritionist' && topic === 'nutrition'` | n/a | n/a | `engine/consultation.ts#advanceConsultationNight`, `#applyNutritionistAdvice` | source-verified |
| Real action required | `spray_field` (gated), `fertilise_field`, `record_crop_plan`, `scout_field` | separate registry entries in `field-work.ts` | Only these handlers create work orders or write crop state | work orders / crop plan persisted separately | enabling hints from `consultEnablingTool` | separate cost postings on the real action | `tools/registry/field-work.ts#spray_field`, `#scout_field`, `#record_crop_plan`; `engine/crop-operations.ts` | source-verified |
| Advice distinguishable from execution | `manage_consultation action=status` (a `suggestion` field) vs `get_observation` alerts (`replyState: 'ready'`) | n/a | `suggestion` is descriptive; the gate reads it but does not remove the separate tool | `suggestion`, `confidence`, `secondOpinion.cleared` persisted independently of any work order | advice alert says "advises <suggestion>; enabling tool <tool> (conflict disclosed)" | n/a | `engine/consultation.ts#consultationAlerts`, `#consultEnablingTool` | source-verified |
| Fee alone changes nothing | n/a | n/a | `requestConsultation` posts ledger and returns; no other mutation | only the request record + ledger | pending alert | fee hits `professional_fees` and cash | `engine/consultation.ts#requestConsultation` | source-verified |

## Trace

1. **Book.** `requestConsultation` validates specialist/topic/brief/caps/cash,
   then computes `briefQuality` and `arrival`, then posts
   `professional_fees` debit / `cash` credit and writes the record. It returns
   `{ id, costCents }` only.
2. **Wait.** Nothing else reads the request until `advanceConsultationNight`
   runs from the finance Night chain.
3. **Resolve.** `advanceConsultationNight` draws on the isolated
   `consult.reliability` RNG stream (`uniform(seed,'consult.reliability',clock.day,'reply:'+id,0)`),
   computes `confidence = clamp(round((accuracy*briefQuality - bias + (draw-0.5)*0.2)*terms*1000)/1000, 0.3, 1)`,
   chooses a suggestion from `CONFIDENT_CONSULT_SUGGESTIONS`, converts confident
   `treat`/`change_plan` to `seek_second_opinion` for a conflicted crop/nutrition
   specialist, and writes `conflictNoted: true`. No field/crop mutation.
4. **Act.** The agent must still call `spray_field` (which re-checks
   `sprayThresholdBlock`), `record_crop_plan`, or `scout_field`. So the advice is
   a priced, noisy input to a separate decision, not a treatment.
5. **Counter-case check.** The only advice-driven engine state change anywhere is
   `applyNutritionistAdvice` (a herd ration change, scoped to `nutritionist`/
   `nutrition`), and it rejects a crop consult. No path in `consultation.ts`
   writes `fields`, `cropStand`, `pests`, or `inventory`.

## Defects touching this stage

- None.
