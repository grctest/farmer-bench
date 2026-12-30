# Stage 5 — Pricing, rate curves and reputation

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The 25,000¢ base fee, 2-day lag, 0.90 accuracy, 0.04 bias, no-conflict flag,
brief-quality curve and deterministic `consult.reliability` draw are all real.
The vet's persisted standing scales both the charged fee and the reply
confidence; the fee scaling is not described in the tool description or
`lat.md` (`VETR-07`).

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Base fee | `manage_consultation action=request` | Phase `M/A/E`, no prerequisite | `SPECIALISTS.vet.costCents = 25000`; fee = `max(1, round(25000 × reputationServiceFeeMultiplier(vetStanding)))` | `ConsultationRecord.costCents` stores the charged amount | `status` exposes `specialists[].costCents` (base) and `vetStanding`; alerts expose `costCents` and `standing` | One `postLedgerEntry`: debit `professional_fees`, credit `cash` | `consultation.ts#SPECIALISTS`, `#requestConsultation`; `reputation.ts#reputationServiceFeeMultiplier` | source-verified; **VETR-07** |
| Fee charged once | same | same | Only `requestConsultation` posts the booking fee; `advanceConsultationNight` posts nothing | Ledger postings are append-only; `assertStateInvariants` checks balanced ledger | n/a | Fee once at booking; no reply-time charge | `consultation.ts#requestConsultation`, `#advanceConsultationNight`; `ledger.ts#postLedgerEntry` | source-verified |
| Accuracy and bias | `advanceConsultationNight` | Night through finance system | `draw = uniform(seed,'consult.reliability',clock.day,\`reply:${id}\`,0)`; `skill = 0.90 × briefQuality`; `confidence = clamp(round((skill − 0.04 + (draw−0.5)×0.2) × vetTerms, 3dp), 0.3, 1)` | Stored `confidence`, `suggestion`; invariant checks confidence 0..1 and suggestion membership | `status` and advice alerts publish confidence and suggestion | none | `consultation.ts#advanceConsultationNight`, `#SPECIALISTS`; `core/rng.ts#uniform` | source-verified |
| Conflict flag | `SPECIALISTS.vet.conflict === false` | n/a | `biasShift = conflict ? bias : 0` → 0; no conflict-driven redirect; conflict-disclosure branch unreachable for vet | `ConsultationRecord.conflictOfInterest = false`; `conflictNoted` absent | `status` reports `conflict: false` | n/a | `consultation.ts#SPECIALISTS`, `#advanceConsultationNight` | source-verified |
| Suggestion set | stored on record | n/a | `confidence < 0.6` → `seek_second_opinion`; else `CONFIDENT_CONSULT_SUGGESTIONS[floor(draw × 4)]` ∈ `{treat, change_plan, investigate, no_action}` | `CONSULT_SUGGESTIONS` closed list; invariant checks membership | `status`/alerts publish `suggestion` | n/a | `consultation.ts#CONSULT_SUGGESTIONS`, `#CONFIDENT_CONSULT_SUGGESTIONS`, `#advanceConsultationNight` | source-verified |
| Brief quality curve | request `brief` | `MIN_BRIEF_CHARS=12`, `MAX_BRIEF_CHARS=4000` | `briefQuality = min(1, max(0.5, 0.6 + storedBrief.length / 200))` | Stored on record; invariant requires 0.5..1 | status publishes `briefQuality`; alerts carry it | n/a | `consultation.ts#MIN_BRIEF_CHARS`, `#MAX_BRIEF_CHARS`, `#requestConsultation`; `invariants-extra.ts#assertConsultationState` | source-verified |
| Next draw cannot exceed model | n/a | n/a | A long brief caps `briefQuality` at 1; accuracy × quality ≤ 0.90; confidence clamps at 1; `vetTerms` is 0.90–1.10 from standing | Bounds checked by invariants | n/a | no cash is created by brief length or arguments | `consultation.ts#requestConsultation`, `#advanceConsultationNight`; `reputation.ts#reputationTermsMultiplier` | source-verified |
| Caller-controlled economics blocked | all consultation tools | schema `additionalProperties: false`; `reputationScore`/`standing` are unknown keys | No handler reads caller standing, fee, accuracy or confidence | `fallbackArgKeysFor('manage_consultation')` does not include reputation inputs | n/a | candidate regression asserts identical ledger for forged args | `tools/registry/consultation.ts`; `consultation.ts#requestConsultation`; `tests/unit/entity-readiness/contractors-veterinarian.test.ts` | source-verified |

## Trace

1. **Rate curve.** For a 12-character brief, `briefQuality = 0.66`; for a
   100-character brief it is 1.0 (capped). With quality `q`, vet mean
   confidence is around `(0.90q − 0.04)` before the ±0.1 noise skew. A
   standing-neutral vet on a full-quality brief therefore yields a confidence
   centred near 0.86, clamped to `[0.3, 1]`.
2. **Reliability stream.** Both `advanceConsultationNight` (`reply:<id>`) and
   `resolveSecondOpinion` (`second:<id>`) draw from `consult.reliability`.
   The reply is seeded by seed + day + request id, so it is deterministic for
   a fixed run.
3. **Standing multipliers.** `COUNTERPARTY.vet` is read through
   `getReputationScore` at request (fee) and reply (terms). No caller argument
   is read. `reputationServiceFeeMultiplier` is 1.0 at neutral 50, 1.05 at 0
   and 0.95 at 100; `reputationTermsMultiplier` is 0.9 at 0, 1.0 at 50, 1.1
   at 100. The reply confidence therefore varies with persisted standing.
4. **Open verification gap.** The prompt's "fixed 25,000¢" description does
   not match the ±5% standing multiplier in code. The code's own tests
   (`VET-01`) assert the multiplier, so VETR-07 is a documentation/description
   fix unless the product intends a fixed fee.
5. **No cash mint.** A consultation never credits cash; the only cash movement
   is the booking debit and a cancel refund/forfeiture.

## Findings touching this stage

- **VETR-07 (Low)** — standing fee scaling is unannounced.
