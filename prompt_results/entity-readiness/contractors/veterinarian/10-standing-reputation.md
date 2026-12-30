# Stage 10 — Standing and reputation consequences

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

`COUNTERPARTY.vet` is real persisted state seeded by default, read by the
consult fee, reply confidence and procedure fees, and updated by booking,
reply, cancellation, scripts and procedures. A damaged/trusted relationship is
observable in the observation's reputation block and in `manage_consultation
status`. The undisclosed fee scaling is `VETR-07`.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Standing entity | n/a | `Object.values(COUNTERPARTY)` seeds `createReputationState` | `getCounterpartyReputation` falls back to neutral if absent | `state.reputation.counterparties['vet']` = `{score, defaults, violations, lastUpdate…, lastReason}` | `buildObservation` reputation array publishes `counterpartyId`, `score`, `band`, `lastReason`, dates | Reputation is not valued into NAV | `reputation.ts#COUNTERPARTY`, `#createReputationState`, `#getCounterpartyReputation` | source-verified |
| Booking write | `manage_consultation action=request` | phase `M/A/E` | `requestConsultation` calls `adjustReputation(booked, COUNTERPARTY.vet, +1, 'consultation booked', clock)` after a successful booking | Score clamped 0..100 with lastUpdate date | status reports `vetStanding.score`; observation reputation block | Fee itself uses score before the write | `consultation.ts#requestConsultation`; `reputation.ts#adjustReputation` | source-verified |
| Reply write | `advanceConsultationNight` | Night | For each due vet reply: `+1` normally; `-1` when `suggestion === 'seek_second_opinion'` | Persisted score; reason `consultation settled` | Observation reputation block | none | `consultation.ts#advanceConsultationNight` | source-verified |
| Cancel write | `manage_consultation action=cancel` | phase `M/A/E` | `adjustReputation(..., COUNTERPARTY.vet, -1, 'consultation cancelled', clock)` | Persisted score | `CONSULTATION_CANCELLED` notice | Refund/forfeiture per stage 7 | `consultation.ts#cancelConsultation` | source-verified |
| Procedure writes | `issue_vet_script`, `manage_livestock action=call_vet`, `euthanize_livestock` | approved tools | Each calls `adjustReputation(..., COUNTERPARTY.vet, +1, ...)` after a successful charge | Persisted score | Observation reputation block | Prices scaled by pre-action score | `tools/registry/animal-care.ts#issue_vet_script`, `#euthanize_livestock`; `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Reliability model | reply resolution | Night | `SPECIALISTS.vet.accuracy = 0.90`, `bias = 0.04`; confidence = `(0.90 × briefQuality − 0.04 + noise) × terms`; no conflict (`conflict: false`) | `confidence` 0..1 and `suggestion` invariants | `status`/alerts show confidence | n/a | `consultation.ts#SPECIALISTS`, `#advanceConsultationNight`; `reputation.ts#reputationTermsMultiplier` | source-verified |
| Standing readout | `buildObservation`, `manage_consultation status` | read paths | `vetConsultStanding` returns `{score, price, terms}`; observation reputation block lists every counterparty | Reads only persisted score | Both surfaces expose score/band | n/a | `consultation.ts#vetConsultStanding`; `observe-views.ts` reputation block; `tools/registry/consultation.ts#consultationToolEntries` | source-verified |
| No caller-supplied reputation | all vet tools | `additionalProperties: false` on `manage_consultation`; other tools have no reputation arg | No handler reads a reputation argument | Regression test asserts forged args leave standing/ledger identical | n/a | n/a | `tools/registry/consultation.ts`; `tests/unit/entity-readiness/contractors-veterinarian.test.ts` | source-verified |

## Trace

1. **Seed and fallback.** `createReputationState()` seeds every counterparty in
   `COUNTERPARTY`, including `vet`, at `DEFAULT_REPUTATION_SCORE = 50`.
   `getCounterpartyReputation` defaults unseen keys to neutral.
2. **Writes and reversals.** Request `+1`, reply `±1`, cancel `-1` (reversing
   the request grant), script `+1`, call_vet `+1`, euthanasia `+1`. Each
   write records the clock day/year and reason.
3. **Consumption.** The persisted score feeds
   `reputationServiceFeeMultiplier` (request fee, call_vet, euthanasia) and
   `reputationTermsMultiplier` (vet reply confidence). It does not create a
   separate stored multiplier.
4. **Observability.** The observation's `reputation` array contains the `vet`
   row with score and `reputationBand`. `manage_consultation status` gives
   `vetStanding: { score, price, terms }`. Nothing in the UI path recomputes a
   second score.
5. **Consistency caveat.** `reputationTermsMultiplier` can raise or lower
   confidence even though the specialist's published accuracy is 90%; this is
   documented in the code comment ("Vet standing scales confidence") but not
   in `lat.md`. The pricing side is captured by VETR-07.

## Findings touching this stage

- **VETR-07 (Low)** — standing fee multiplier is not documented in the tool
  description or `lat.md`.
