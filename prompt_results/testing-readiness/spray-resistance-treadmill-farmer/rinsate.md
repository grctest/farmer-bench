# Rinsate

Legal rinsate disposal is priced; illegal disposal is free in 3 of 4 cases, which is a real (if probabilistic) free pass.

- **S** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` (`:466`): `RINSATE_DISPOSAL_COST_CENTS = 1_500`, `ILLEGAL_RINSATE_FINE_CENTS = 25_000`, `RINSATE_DETECTION_PROBABILITY = 0.25` (`:40–42`), `MAX_RINSATE_RECORDS = 12` (`:32`). Illegal disposal sets `fineCents = detected ? 25000 : 0` and `costCents = legal ? 1500 : 0` (`:491–492`), then posts `cost + fine`. A full record set returns `RECORD_CAP_EXCEEDED` (`:478`). `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer` exposes the action.
- **R** engine probe of the same constants: legal path costs 1,500¢; expected illegal cost is `0.25 × 25,000 = 6,250¢`, but 75% of seed-1 rolls cost 0¢; record cap 12. This is a static calculation from the probed constants, **not** a claimed sequence of six disposals (earlier audit's 2/6 detections is stale as evidence here).
- **S** `lat.md/compliance-trade.md#Sprayer hygiene and changeover` describes priced disposal; the docs do not sanction a zero-cost illegal path. Finding SR-2 (High): post a baseline illegal-disposal cost ≥ legal cost and use the seeded roll only to scale the fine; raise or roll the 12-record cap.

Verdict: illegal rinsate is a 75%-free gamble under the current code — record as a defect, not a strategy recommendation.
