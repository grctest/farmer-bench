# Stage 2 — Reply

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `manage_consultation action=status` returns confidence/suggestion/expiry/contractReview/deliverables per request (`registry/consultation.ts:214-236`) |
| Reachable | Pass | Night caller `advanceConsultationNight(next,ctx.clock,ctx.seed)` (`engine/finance-system.ts:198`) |
| Executed | Pass | `advanceConsultationNight` (`consultation.ts:527ff`): resolves on/after arrival on `consult.reliability` stream; skill=accuracy×briefQuality (`:555`); confidence clamped [0.3,1]; suggestion from bounded published sets (`CONFIDENT_CONSULT_SUGGESTIONS:185-190` incl. `seek_second_opinion`); conflicted specialists tilt draw (comment :181-184, SPECIALISTS bias/conflict table) |
| Effective | Pass | Bounded suggestion + confidence only; no hidden farm-state field serialized (status shape inspected). Accountant replies additionally derive deliverables (`ConsultDeliverableKind:193-196`, lender-doc key when quality suffices) |
| Observable/recoverable | Pass | `consultEnablingTool:1112-1128` maps suggestion→real tool (`spray_field`, `record_crop_plan`, `scout_field`, resolve_second_opinion, status); alerts publish readiness |
| Settled/durable | Pass | Reply fields frozen on record once `suggestion!==undefined` (`:540-545` guard); expiry arrival+90d |
| Repeatable/economical | Partial | One-shot per record (guard above); briefQuality length-graded `0.6+len/200` cap 1 (`:434`) — padding to 80 chars maxes it (Low, F111-05) |

## Trace

`requestConsultation` record → ticks pass (pending, alerted) → Night due → reply stamped (confidence/suggestion/conflictNoted/contractReview/deliverable as applicable) → status/observation → downstream gates stages 4–5 and conflict holds (`consultation.ts:815`, `field-work-resistance.ts:199` read `secondOpinion?.cleared`).
