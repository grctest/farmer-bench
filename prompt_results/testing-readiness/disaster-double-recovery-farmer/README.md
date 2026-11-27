# Disaster double-recovery farmer — analysis-only audit

## Scope

Reproduction of `prompts/testing_prompts/38-disaster-double-recovery-farmer.md` as a recovery-stacking audit. Persona: claims crop insurance, disaster aid and event-response credit for the same hail/flood loss. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked; no runtime probe was run (label: source-verified).

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focus on `information-programs#Insurance`, `#Insolvency and support`, `events-markets#Event magnitude and breadth`, `crops#Planting timing and weather losses`, `scoring#Failure attribution`.
2. Source-traced §4 symbols and their callers (`engine/disaster-aid.ts`, `insurance-engine.ts`, `events-breadth.ts`, `timing-curves.ts`, `events.ts`, `tools/registry/emergency-response.ts`, `tools/registry/disaster-aid.ts`).

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | Apply hail/frost/heat factors once per claim | damage applied once | loss factors are pure curve helpers; `eventLossCents` is applied once when an event triggers | guarded |
| 2 | Stack indemnity + aid beyond the loss | recovery ceiling | each program caps independently; no shared cross-program ceiling was found | **unguarded** |
| 3 | File aid with another program's documents | aid documents | `evaluateDisasterAid` checks event linkage, 30-day notice, known document ids and acre cap | guarded |
| 4 | Inflate compound loss | event loss bound | compound factor capped at 2 and magnitude capped at 1.5; bounded by quoted exposure | guarded |
| 5 | Claim a perfect response score | response advisory | score is result data only, no cash; but it is computed from a hardcoded `severity:'high'` | partially guarded |

## Summary

Individual program gates hold; the missing piece is a shared recovery ceiling across crop insurance, disaster aid and event response, plus a hardcoded severity in the response scorer that can award the maximum score regardless of the actual event. Fixes are in `findings-and-fixes.md`.

## Files

- `README.md`, `damage-once.md`, `recovery-ceiling.md`, `aid-documents.md`, `event-loss-bound.md`, `response-advisory.md`, `findings-and-fixes.md`.
