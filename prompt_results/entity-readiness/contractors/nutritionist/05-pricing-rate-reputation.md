# 5. Pricing, rate curves and reputation

## Scope

Verify the 12,000¢ fee is fixed by `SPECIALISTS` and charged once to
`professional_fees`; reliability is 0.82 with 0.10 bias and is never
caller-controlled; `briefQuality = clamp(0.6 + length/200, 0.5, 1)` bounds the
reply improvement; the conflict flag is persisted and read; and no brief or
argument can mint cash or inflate accuracy beyond the published model.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Persistence / invariant | Observation | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Catalog fee | `costCents: 12000` | `requestConsultation` | fee = `round(12000 * standing multiplier)` | invariant allows ±10% for standing-priced specialists | status `specialists[].costCents` + `costCents` in alert | `professional_fees` debit / `cash` credit once | `SPECIALISTS.nutritionist` | source-verified |
| Fee charged once | `manage_consultation action=request` | `requestConsultation` | one `postLedgerEntry` | `record.costCents` | status | once per booking | `requestConsultation` | source-verified |
| No re-charge on reply | — | `advanceConsultationNight` | no ledger | — | — | none | `advanceConsultationNight` | source-verified |
| Accuracy 0.82 | `SPECIALISTS` | `advanceConsultationNight` | `skill = accuracy * briefQuality` | `confidence` in [0.3,1] | status `confidence` | — | `SPECIALISTS` | source-verified |
| Bias 0.10 | `SPECIALISTS` | `advanceConsultationNight` | `confidence = (skill - bias + (draw-0.5)*0.2)`, `actionDraw = draw - bias` | — | status | — | `advanceConsultationNight` | source-verified |
| Brief quality formula | `briefQuality` | `requestConsultation` | `min(1, max(0.5, 0.6 + len/200))` on stored text | stored on record | alert/status | — | `requestConsultation` | source-verified |
| Brief cap | `MAX_BRIEF_CHARS = 4000` | `requestConsultation` | rejects over-long; grades stored text | — | `VALIDATION_ERROR` | no charge | `requestConsultation` | source-verified |
| Conflict durable | `conflictOfInterest` / `conflictNoted` | request + Night | from catalog only | `assertConsultationState` equality | status/alert | — | `advanceConsultationNight` | source-verified |
| No cash mint / accuracy inflation | schema rejects unknown args; brief only affects quality | — | no cash path from brief | invariants validate `costCents`, `briefQuality` | — | — | `assertConsultationState` | source-verified |

## Trace

- **Fee:** `requestConsultation` reads `SPECIALISTS.nutritionist.costCents`
  (12,000). The effective fee is multiplied by
  `reputationServiceFeeMultiplier(getReputationScore(state,
  COUNTERPARTY.nutritionist))`, i.e. `1.0` at neutral 50 and 0.95..1.05 across
  0..100 standing (see NUTR-06). The exact same `feeCents` is posted as a
  balanced `professional_fees` debit / `cash` credit and copied into
  `record.costCents`.
- **Reply accuracy:** `advanceConsultationNight` computes
  `skill = 0.82 * request.briefQuality`;
  `confidence = clamp(round((skill - 0.10 + (draw-0.5)*0.2)*1000)/1000, 0.3, 1)`.
  The confidence ceiling with `briefQuality = 1` is 0.82; the published bias
  lowers expected confidence and shifts the suggestion draw toward the
  action end.
- **Brief quality:** `briefQuality = Math.min(1, Math.max(0.5, 0.6 +
  storedBrief.length / 200))`; retained text is capped at 4,000 chars (and the
  test clips the stored brief at 500). So a longer brief cannot buy more than
  0.82 accuracy.
- **Conflict:** `conflictOfInterest` is set at booking from
  `SPECIALISTS.nutritionist.conflict` and `assertConsultationState` rejects any
  record whose flag differs from the catalog. `conflictNoted` is written at
  reply time.
- **Forgery:** the tool schemas reject unknown properties; no brief/argument
  reaches the fee or accuracy calculations (the handlers ignore caller
  `cost`, `accuracy`, `confidence`).

## Caveat

The advertised "fixed" fee is standing-scaled (NUTR-06); status exposes
`nutritionistStanding` so the multiplier is discoverable. The rating curve
itself is bounded to 0.82 / 0.10 and cannot be inflated by caller input.

## Stage outcome

**Settled / pricing: mostly functional (source-verified).** Fee posting,
accuracy/bias bounds, brief-quality clamp and conflict persistence are live;
fee scaling is a Low documentation/discoverability deviation.
