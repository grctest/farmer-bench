# Stage 5 – Pricing, rate curves and reputation

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

The 25,000¢ fee is fixed by `SPECIALISTS` and charged once to `professional_fees`; reliability is 0.90 with a 0.04 bias rather than caller-controlled; `briefQuality = clamp(0.6 + length/200, 0.5, 1)` affects the reply only within documented bounds; `COUNTERPARTY.vet` standing is read from persisted state; no brief length or argument can create cash or inflate accuracy beyond the published model.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 5.1 | Base fee 25,000¢ is declared by `SPECIALISTS.vet` | source-verified | `consultation.ts` l.39 | Pass |
| 5.2 | The charge is exactly 25,000¢ | source-verified | `consultation.ts` l.463-474: `max(1, round(costCents × reputationServiceFeeMultiplier(vet score)))` | **Partial** – 25,000¢ only at neutral standing 50; range is 23,750¢–26,250¢ (`reputation.ts#reputationPriceMultiplier` l.103-106 → `#reputationServiceFeeMultiplier` l.119-121) |
| 5.3 | The fee is charged once, to `professional_fees`, with cash re-derived from the ledger | source-verified | `consultation.ts` l.523-547 | Pass |
| 5.4 | 0.90 accuracy and 0.04 bias come from the catalog, not the caller | source-verified | `consultation.ts` l.41-42 read at l.621 and l.628; `requestConsultation` accepts neither | Pass |
| 5.5 | Brief quality is exactly the documented clamp | source-verified | `consultation.ts` l.495-497: `min(1, max(0.5, 0.6 + trimmed.length / 200))` | Pass (the 0.5 floor is unreachable while `MIN_BRIEF_CHARS` is 12 – the minimum is 0.66) |
| 5.6 | Brief quality affects the reply only through `skill = accuracy × briefQuality` | source-verified | `consultation.ts` l.621 | Pass |
| 5.7 | `COUNTERPARTY.vet` is persisted state, pre-seeded at 50 | source-verified | `reputation.ts#COUNTERPARTY.vet` l.28; `#createReputationState` l.518-526; opening seed `scenario.ts` l.811-815 | Pass |
| 5.8 | No brief or argument mints cash | source-verified | the only ledger entry is the fee debit (l.523-539); the reply posts nothing (l.593-788) | Pass |
| 5.9 | A long brief cannot inflate accuracy past 0.90 | source-verified | `briefQuality ≤ 1` (l.497), so `skill ≤ 0.90` (l.621); confidence can still be clamped to 1.0 from noise/terms (l.623-631) | Pass (confidence ≠ accuracy) |
| 5.10 | The brief's *content* affects the reply | source-verified | `brief` is only trimmed/stored/deduped (`consultation.ts` l.412, l.433, l.511); `advanceConsultationNight` reads only `briefQuality` (l.621) | **Fail** – padding to 80 characters maximizes quality with any text (VET-101) |
| 5.11 | The published standing multiplier matches the fee multiplier | source-verified | `vetConsultStanding` l.1648-1654 returns `counterpartyReputationMultipliers` → `price = reputationPriceMultiplier`, but the fee uses `2 - price` (l.119-121 of `reputation.ts`) | **Fail** – readout points the opposite way (VET-114) |
| 5.12 | The specialist's "accuracy" is measured or verified against any outcome | source-verified | no comparator between `suggestion` and herd/crop/finance truth anywhere; the draw is independent (l.613-641) | **Fail** – accuracy is a confidence parameter only (VET-101) |

## Persona arithmetic (source-derived)

At neutral standing (`terms = 1.0`):

- Brief 12 chars → `briefQuality = 0.66`; `confidence = 0.554 + 0.2·(draw−0.5)` ∈ [0.454, 0.654]; `P(seek_second_opinion) = P(confidence < 0.6) = 0.73`.
- Brief ≥ 80 chars → `briefQuality = 1.0`; `confidence = 0.86 + 0.2·(draw−0.5)` ∈ [0.76, 0.96]; verification never triggers; the four confident suggestions are equiprobable.
- The suggestion index is `floor(draw × 4)` over `CONFIDENT_CONSULT_SUGGESTIONS` (l.637-641) – a pure function of the draw, with no herd input.
- Fee multiplier across standing 0..100: `2 − (0.95 + score/1000)` ∈ [0.95, 1.05]; at score 100 the status readout says `price = 1.05` while the farm actually pays `0.95 × 25,000 = 23,750¢`.

**Loop dimensions** – Tool/schema: `manage_consultation action=request|status`; `specialistId`, `topic`, `brief`. Registration/availability: `registry.ts` l.149; `M/A/E`. Handler: `requestConsultation` (fee l.463-474), `advanceConsultationNight` (confidence l.621-631), `vetConsultStanding` (l.1648-1654), status (`registry/consultation.ts` l.211-278). Engine mutation: record `costCents`, `briefQuality`, `confidence`, `suggestion`. Scheduler/Night: reply by `advanceConsultationNight`. Persisted state/invariants: fee band 0.9–1.1 × 25,000 (`invariants-extra.ts` l.1587-1592), `briefQuality` 0.5–1 (l.1596-1597). Observation/alert: status specialists + `vetStanding` (`registry/consultation.ts` l.226-250); alert fields. Ledger/NAV: `professional_fees` debit (l.523-539); NAV l.839. Source symbol: `SPECIALISTS`, `reputationServiceFeeMultiplier`. Evidence class: source-verified arithmetic; no runtime probe.

## Full trace

`requestConsultation` reads `COUNTERPARTY.vet` through `getReputationScore` (l.468) → `reputationServiceFeeMultiplier` (l.467-470) → fee (l.471-474) → `professional_fees`/`cash` posting (l.523-539) → `finance.cashCents` from the ledger (l.545) → vet standing +1 (l.548-556). At reply, `vetTerms = reputationTermsMultiplier(vet score)` (l.601-603) multiplies confidence (l.628), and standing moves +1/−1 (l.765-786). `manage_consultation action=status` publishes `vetStanding` (registry l.250) and the base fee per specialist (l.226-237). NAV reads cash (`scoring.ts` l.839), so the fee is a one-time NAV cost with no modelled return.

## Verdict

**Partial.** The fee, bias, brief-quality formula and persisted standing are real and caller-proof, but the fee is standing-scaled rather than fixed, the status multiplier is inverted relative to the charge, and the "accuracy" parameter never meets an outcome to be accurate about.
