# Stage 3 — Service fees (vet / nutritionist / contractor)

**Verdict: PARTIAL. Vet fees really fall with standing (two paths);
nutritionist/agronomist consultation fees do not (REP-01, reproduced);
contractor fees fall only indirectly through capacity.**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `manage_consultation` request/status; vet procedures via animal-care tools; `hire_contractor` | `tools/registry/consultation.ts`, `animal-care.ts:1544-1551`, `machinery/hire-contractor.ts` |
| Reachable | Persisted specialist scores; consultation caps 24 total / 6 per specialist/year | `consultation.ts:94-101,388-399` |
| Executed (vet) | `requestConsultation`: fee = `round(25,000 × reputationServiceFeeMultiplier(vetScore))`, debited `professional_fees`; +1 vet reputation on booking | `:402-411,452-485` |
| Executed (vet procedures) | Euthanasia path: vet fee 15,000c and disposal 2,500c×head both × `reputationServiceFeeMultiplier` | `animal-care.ts:1546-1551` |
| Executed (nutritionist/agronomist) | **Fee multiplier hard-coded to 1** for non-vet (`:402-407`); their scores still +1 per booking (`:486-509`) and multipliers are published by `nutritionistConsultStanding`/`cropConsultantStanding` (`:1541-1567`) | as listed |
| Effective | Service-fee multiplier = `2 − reputationPriceMultiplier(score)`: score 100 → 0.95, 50 → 1.00, 0 → 1.05 | `reputation.ts:127-129` |
| Effective (contractor) | Score adjusts remaining capacity pct (`0.8 + score/250`, cap 100) → `contractorRate` curve (1 + 1.5·booked², cap 2.5×) lowers the per-acre rate at high standing | `contractor-capacity.ts:440-453,499-514`, `commercial-helpers.ts:16-29`, hire `contractorContext:132-141` |
| Observable | Status views publish vet/nutritionist/agronomist `{score, band, price, terms}`; contractor score in capacity context | `consultation.ts:1531-1567` |
| Settled/durable | Fees post once per booking (duplicate brief/key rejected `:356-387`); standing increments persist | `:452-509` |
| Repeatable | Vet +1/booking can walk the fee down 1 pt at a time (max 6/yr/specialist); nutritionist/agronomist scores rise with no fee effect (REP-01 asymmetry) | `:391-399,477-509` |

## Complete trace

Consultation: registry `manage_consultation` →
`requestConsultation(state, specialistId, topic, brief, clock, requestKey)`
(`consultation.ts:306`): scope checks → duplicate/cap checks → fee:
```ts
const feeMultiplier = specialistId === 'vet'
  ? reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))
  : 1;
const feeCents = Math.max(1, Math.round(specialist.costCents * feeMultiplier));
```
(`:400-411`; specialists/costs `:35-84`: vet 25,000c, agronomist 15,000c,
nutritionist 12,000c, accountant 20,000c, lawyer 30,000c, union_rep 5,000c.)
→ `professional_fees`/`cash` ledger → reputation +1 for vet, agronomist
(+cropConsultant mirror), nutritionist only (`:477-509`) → Night reply with
vet terms scaling confidence (`:535-556`, vet-only again).

So the prompt's REP-01 is exact: at nutritionist score 100 the status view
publishes price 1.05/terms 1.10 (implying a 0.95 service multiplier ≈
11,400c), but a booking still charges 12,000c. Same for agronomist
(15,000c vs implied 14,250c). Accountant/lawyer/union_rep have no
`COUNTERPARTY` key at all — correctly flat, but also unpublished.

Contractor: `hire_contractor` quote path computes
`contractorAdjustedRemainingPct(quote, {contractorScore})`
(`hire-contractor.ts:132-157` for tiling; same helper in booking paths) →
`contractorRate(base, remaining)` (`commercial-helpers.ts:16-29`). Standing
never multiplies the fee directly; at a saturated pool (remaining→0) the
rate is at/near the 2.5× ceiling regardless of score (factor caps at 100),
so the discount exists only with spare capacity. Job completion credits
contractor reputation +2 (`hire-contractor.ts:1129-1142`) — the same
per-call farming shape as REP-02, bounded by real crew-day bookings.

Vet reply confidence also scales with vet terms at Night (`:535-565`) — a
real second vet-standing effect, correctly vet-scoped in code and comments.
