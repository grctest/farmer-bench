# Stage 10 – Standing and reputation consequences

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

`COUNTERPARTY.vet` is real persisted state that the consultation and procedures read and update; reliability 0.90/0.04 bias is applied consistently to the suggestion; a damaged or trusted relationship is observable; reputation cannot be caller-supplied; the `consult.reliability` stream reflects the specialist's recorded accuracy.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 10.1 | `COUNTERPARTY.vet` is a real key, pre-seeded at 50 | source-verified | `reputation.ts` l.28; `createReputationState` l.518-526; `scenario.ts` l.811-815 | Pass |
| 10.2 | The consult fee reads persisted vet standing | source-verified | `consultation.ts` l.463-474 | Pass |
| 10.3 | The consult reply confidence reads persisted vet standing | source-verified | `consultation.ts` l.601-603, l.622-628 | Pass |
| 10.4 | Procedures read persisted vet standing | source-verified | `call-vet.ts` l.45-53; `animal-care.ts` l.1660-1666 | Pass |
| 10.5 | Booking, reply, cancel, script, call and euthanasia update standing | source-verified | `consultation.ts` l.548-556 (+1), l.761-786 (±1), l.1606-1614 (−1); `animal-care.ts` l.1579-1585 (+1), l.1704-1710 (+1); `call-vet.ts` l.76-90 (+1) | Pass |
| 10.6 | Scores are bounded 0..100 and persist with a reason/day stamp | source-verified | `reputation.ts#adjustReputation` l.196-249 (`clampScore` l.529-535) | Pass |
| 10.7 | The relationship is observable | source-verified | `manage_consultation action=status` → `vetStanding` (`registry/consultation.ts` l.250); `get_reputation` (`registry/community.ts` entries; `reputation.ts#counterpartyReputationMultipliers` l.180-190) | Pass |
| 10.8 | Caller-supplied standing is ignored | source-verified | no standing arg in `requestConsultation` l.367-374; committed test `contractors-veterinarian.test.ts` l.130-151 | Pass |
| 10.9 | 0.90/0.04 is applied consistently to the reply | source-verified | `skill = accuracy × briefQuality` (l.621), `− bias` (l.628); the vet's bias does not shift the action draw because `conflict: false` (l.635-637) | Pass as a formula; it is not a measured reliability (VET-101) |
| 10.10 | The `consult.reliability` stream reflects recorded accuracy | source-verified | the draw is `uniform(seed,'consult.reliability',clock.day,\`reply:<id>\`,0)` (l.614-620); accuracy enters only through the confidence formula | Partial – the stream is a seed draw; accuracy is a parameter, not a realized property |
| 10.11 | Higher standing is presented as a cheaper consult | source-verified | `vetConsultStanding` l.1648-1654 returns `price = reputationPriceMultiplier` (rises with standing) while the fee uses `2 − price` (falls) | **Fail** – the readout is inverted for a service fee (VET-114) |
| 10.12 | A damaged/trusted relationship is banded | source-verified | `reputationBand` (`reputation.ts` l.93-100; trusted ≥ 85 = `REPUTATION_TRUSTED_MIN_SCORE` l.90) | Pass – status publishes score/price/terms but not the band for vet; `get_reputation` bands it |

**Loop dimensions** – Tool/schema: `manage_consultation action=status|request|cancel|resolve_second_opinion`; `get_reputation` (`counterpartyId|id`); procedure tools read standing internally. Registration/availability: `registry.ts` l.149; `M/A/E`; `get_reputation` registered by `communityToolEntries`. Handler: `requestConsultation`, `advanceConsultationNight`, `cancelConsultation`, `callVetLivestock`, `euthanize_livestock`, `issue_vet_script`. Engine mutation: `adjustReputation` on `COUNTERPARTY.vet`. Scheduler/Night: reply standing delta inside `advanceConsultationNight`. Persisted state/invariants: `state.reputation.counterparties.vet` clamped 0..100 (`reputation.ts` l.196-249, l.529-535). Observation/alert: `manage_consultation status` `vetStanding` (`registry/consultation.ts` l.250); `get_reputation` view (`reputation.ts` l.180-190). Ledger/NAV: standing changes prices, not NAV directly. Source symbol: `COUNTERPARTY`, `reputationServiceFeeMultiplier`, `adjustReputation`. Evidence class: source-verified; committed negative test for caller standing (`contractors-veterinarian.test.ts` l.130-151); no runtime probe.

## Full trace

`getReputationScore(state, COUNTERPARTY.vet)` (`reputation.ts` l.150-155) → `getCounterpartyReputation` (l.136-147) → persisted `state.reputation.counterparties.vet` or the neutral default. Writers: `adjustReputation` (l.196-249), called by the consult booking/reply/cancel and by the script/call/euthanasia handlers. Readers: the fee (consult, call, euthanasia), the reply confidence (`terms`), and the status/`get_reputation` readouts. No caller can supply a score: the tool schemas do not declare one (and the committed negative test asserts it).

## Verdict

**Partial.** Standing is genuine persisted state with real read and write sites, and it is observable. The published `price` multiplier is inverted relative to the fee actually charged, and the advertised 0.90 reliability is never realized or checked against an outcome – it only scales the confidence number.
