# Stage 5 — Confidence scope

**Question:** is the reply limited to the specialist's domain rather than omniscient across the farm?

**Source-verified — yes.** `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` gives exactly one topic per specialist (vet→health, agronomist→crop, nutritionist→nutrition, accountant→finance, lawyer→contract, union_rep→labour). `requestConsultation` rejects `VALIDATION_ERROR` for a topic outside `CONSULT_TOPICS` (line 311) or outside that specialist's list (line 314), and additionally refuses a `health` consult with no livestock (line 327).

At reply time, confidence is `clamp(round((accuracy × briefQuality − bias + (draw − 0.5)×0.2) × vetTerms × 1000)/1000, 0.3, 1)` (lines 544-554) — bounded by the specialist's published accuracy and bias, never a global truth estimate. Deliverables are domain-scoped too: only an accountant's `finance` consult derives a `cash_flow_projection` with a `documentKey` gated by `MIN_PROJECTION_QUALITY` (lines 566-590), and only a `contract` consult gets a `contractReviewVerdict` (line 597-599). `unionRepLabourAdvice`/`unionRepLabourBlock` restrict labour guidance to fresh union-rep replies (lines 1065-1123).

**Verdict:** functional. No finding.
