# Stage 5 — Confidence scope

Question: is the reply limited to the specialist's domain rather than omniscient across the farm?

## What works

- `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` is a closed map (vet→health, agronomist→crop, nutritionist→nutrition, accountant→finance, lawyer→contract, union_rep→labour) and `requestConsultation` rejects a topic outside it with `VALIDATION_ERROR` naming the field (source-verified, lines ~395–425).
- A health consult also requires a livestock herd to exist.
- Confidence is `clamp(accuracy * briefQuality - bias + (draw-0.5)*0.2, 0.3, 1)` times the vet's standing terms; it is never read from hidden farm truth (lines ~615–635).

## What is broken or missing

- Confidence is not evidence-weighted: the reply for vet/lawyer/nutritionist/union_rep ignores herd, contract or ration state entirely. The suggestion is an index into a fixed list driven by the same draw, so a confident vet reply can be `no_action` while a herd is sick (F2). Only the accountant branch reads cash flow/tax election, and only the crop-conflict branch overrides to `seek_second_opinion`.

## Evidence

- Source-verified: `consultation.ts` lines 36–170, 395–425, 615–710.
