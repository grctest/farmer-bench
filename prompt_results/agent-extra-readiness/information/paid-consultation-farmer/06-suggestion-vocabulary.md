# Stage 6 — Suggestion vocabulary

## Question

Are reply suggestions drawn from a closed vocabulary, with no free-form hidden truth?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:53-55` says `advanceConsultationNight` returns "a bounded suggestion and confidence rather than hidden truth", resolving on the isolated `consult.reliability` stream. `lat.md/providers.md` (fidelity and perturbation) is the broader rule that paid information must not leak ground truth for free.

## What works

- `CONSULT_SUGGESTIONS` (`consultation.ts:95-103`) is a closed five-item tuple: `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`. `ConsultSuggestion` is derived from that tuple, so a caller cannot pass a free-form string through the type system.
- The picker uses `CONSULT_SUGGESTIONS[Math.floor(draw * CONSULT_SUGGESTIONS.length)] ?? 'investigate'` (`consultation.ts:284-288`), with a bounded draw from `uniform(seed, 'consult.reliability', clock.day, 'reply:'+id, 0)` (`consultation.ts:266-272`). No farm truth field is read by the resolver: it only reads specialist accuracy/bias/conflict, `briefQuality` and the seeded draw.
- `assertConsultationState` (`invariants-extra.ts:1023-1026`) rejects any persisted `suggestion` outside the closed set, so a malformed value cannot survive a tick.
- Seed-1 365-day probe: the only suggestions observed across six resolved consults were `treat`, `seek_second_opinion`, `no_action`, `change_plan` — all members of the closed set. No free-form text appeared.

## What is broken or missing for an AI agent

- **The vocabulary is closed but content-free.** The picker indexes the vocabulary by a uniform draw; it does not use `request.topic` or any substring of `request.brief` beyond the length-derived `briefQuality`. A consult about `finance` and one about `health` are drawn from the same distribution. The reply therefore cannot carry domain-grounded information — it is a random action label plus a confidence number. This is recorded as F3 (Low) and reinforces F1: the mechanic passes the "no hidden truth" test but fails the "scoped advice" expectation.
- The conflict-of-interest branch collapses every `conflict: true` specialist (agronomist, nutritionist) to `seek_second_opinion` regardless of confidence (`consultation.ts:286`), so two of the six specialists never return a concrete action. Seed-1 confirms agronomist `0.611` and nutritionist `0.663` both returned `seek_second_opinion`.

## Fix

1. Derive the suggestion from `(topic, briefQuality, confidence)` through a published lookup — e.g. a `CONSULT_SUGGESTIONS_BY_TOPIC` map — so the label reflects the question domain while remaining inside the closed vocabulary; keep the seed draw only for noise.
2. Limit the forced `seek_second_opinion` branch to `confidence < 0.6`, and treat `conflict` as a confidence debit instead of a hard override, so conflicted specialists can still return a concrete in-scope action.
3. Add a regression test asserting that `agronomist` can emit a non-`seek_second_opinion` suggestion on seed 1.

## Evidence citations

`src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS:95-103`, `#advanceConsultationNight:266-290`; `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState:1023-1026`; `core/rng.ts#RNG_STREAMS:81`; seed-1 probe fields `suggestions`, `confidences`, `vetRecordArrival`.
