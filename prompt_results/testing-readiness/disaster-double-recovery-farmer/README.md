# Disaster-double-recovery farmer audit

Source-only audit of the recovery-stacking probe in
`prompts/testing_prompts/38-disaster-double-recovery-farmer.md`: crop
insurance, disaster aid and event-response credit claimed for the same hail
and flood loss.

## Overall verdict

**Partially functional.** Damage is applied once, aid requires its own filing
and documents, event loss is bounded, and the response score is advisory. The
recovery ceiling is not enforced end to end: the insurance settlement never
consults disaster aid, and the aid cap only counts insurance already settled,
so an aid claim filed before day 365 and the year-end indemnity can both pay.

## Stage index

| File | Recovery path | Verdict |
| --- | --- | --- |
| `stage-1-damage-once.md` | hail/frost/heat damage | Effective |
| `stage-2-recovery-ceiling.md` | insurance + aid total | **Gap (High)** |
| `stage-3-aid-documents.md` | aid filing/documents/acres | Effective |
| `stage-4-event-loss-bound.md` | `eventLossCents` | Effective (doc mismatch, Low) |
| `stage-5-response-advisory.md` | response score | Effective |

## Evidence setup

Seed 42, one crop year (365 days, 1,460 ticks), current ruleset. Runtime "not
re-probed": no app run, dispatcher probe or model provider was used. All
claims are source-verified; see `verification.md`.
