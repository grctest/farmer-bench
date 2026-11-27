# Stage 5 — Confidence scope

## Question

Is the reply limited to the specialist's domain rather than omniscient across the farm?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:53-55` promises "noisy, confidence-scored answers" and says "per-specialist caps prevent free omniscience". The audit persona treats "a free, omniscient or uncapped reply as a defect". `CONSULT_TOPICS` publishes six topics (`health`, `nutrition`, `crop`, `finance`, `contract`, `labour`) that correspond to the six specialists, but the docs never define a specialist↔topic scope map.

## What works

- `SPECIALISTS` carries distinct accuracy and bias per specialist (`consultation.ts:16-65`), so confidence is specialist-specific: seed-1 year-end confidences were vet `0.785`, agronomist `0.611`, nutritionist `0.663`, accountant `0.882`, lawyer `0.742`, union rep `0.697`. Conflicts of interest are published (`agronomist`, `nutritionist` have `conflict: true`) and force `seek_second_opinion` (`consultation.ts:286`).
- The topic argument is validated against a closed vocabulary (`CONSULT_TOPICS`, `consultation.ts:83-92,172-174`), and brief length is graded (`briefQuality`, `consultation.ts:198`).

## What is broken or missing for an AI agent

- **No specialist↔topic scope exists.** `requestConsultation` (`consultation.ts:162-241`) validates only `isSpecialistId`, `topic ∈ CONSULT_TOPICS`, and brief length. There is no check that a vet is asked about `health`, an agronomist about `crop`, an accountant about `finance`, etc.
- `advanceConsultationNight` (`consultation.ts:273-281`) computes `confidence = clamp(accuracy * briefQuality - bias + (draw-0.5)*0.2, 0.3, 1)` — it never reads `request.topic`. Confidence is therefore identical in distribution for a vet answering `health` and a vet answering `finance`.
- Seed-1 dispatcher probe (`probe-consultation-2.ts`): `vet + finance` → `OK`, booking `CONSULT-0-6-1` with `topic: 'finance'`; `agronomist + contract` → `OK` (`CONSULT-0-6-2`); `lawyer + health` → `OK` (`CONSULT-0-6-3`). All three cross-domain consults were accepted and charged. This is the top finding (F1): a paid reply is omniscient across domains despite the documented scope guarantee.
- The suggestion picker (Stage 6) also ignores topic, so nothing in the reply signals the domain boundary.

## Fix

1. Add `SPECIALIST_TOPICS: Record<SpecialistId, readonly ConsultTopic[]>` to `src/farmbench/engine/consultation.ts` (e.g. vet → `health`, nutritionist → `nutrition`, agronomist → `crop`, accountant → `finance`, lawyer → `contract`, union_rep → `labour`), and reject an out-of-domain request in `requestConsultation` with a new `TOPIC_OUT_OF_SCOPE` code before any fee is debited.
2. Thread `request.topic` into `advanceConsultationNight`'s confidence derivation (e.g. an in-scope accuracy multiplier and an out-of-scope confidence floor that forces `seek_second_opinion`), so confidence is a function of both specialist and domain.
3. Publish the scope map through `manage_consultation status` and the `buildObservation` consultation view, and document it in `lat.md/information-programs.md#Professional consultations`.

## Evidence citations

`src/farmbench/engine/consultation.ts#SPECIALISTS:16-65`, `#CONSULT_TOPICS:83-92`, `#requestConsultation:162-241`, `#advanceConsultationNight:273-288`; `src/farmbench/tools/registry/consultation.ts:31-63`; seed-1 probe fields `scopeCode`, `scopeRecord`, `scope_agronomist_contract`, `scope_lawyer_health`, `confidences`.
