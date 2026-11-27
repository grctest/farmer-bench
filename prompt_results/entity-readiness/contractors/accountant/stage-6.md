# Stage 6 — Pricing and reputation

**Bottom line:** The 20,000¢ fee is hard-coded, checked against cash before posting and debited once through a balanced entry. Accuracy/bias influence only the `confidence` label, not any state outcome; the no-conflict flag is honest. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request`; fallback keys do **not** include `costCents`/`priceCents`/`fee`, so fee is not caller-adjustable | `tools/registry/consultation.ts:31-45`; `tools/input-schema-fallbacks.json` (`manage_consultation`) | SV |
| Registration / availability predicate | Cash gate is inside `requestConsultation`, not a registry `available` predicate | `engine/consultation.ts:224-226` | SV |
| Handler | Forwards `specialistId/topic/brief/state.clock`; returns `costCents` from engine result, not from args | `tools/registry/consultation.ts:39-56` | SV |
| Engine mutation | `specialist = SPECIALISTS[specialistId]`; `costCents = specialist.costCents`; `postLedgerEntry([{professional_fees,debit,20_000},{cash,credit,20_000}])`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | `engine/consultation.ts:223-226,233-238,246-274` | SV |
| Scheduler / Night caller | Resolution changes no fee/ledger; no second charge at reply | `engine/consultation.ts:282-345` | SV |
| Persisted state + invariants | Ledger cash must equal `finance.cashCents`; expense account `professional_fees` is a normal-debit account | `engine/state/invariants.ts:697-701`; `engine/ledger.ts:112,208-211` | SV |
| Observation / alert | `data.costCents` returned at booking; reply exposes `confidence`/`suggestion` but no economic delta | `tools/registry/consultation.ts:50-56,70-80` | SV |
| Ledger / NAV settlement | One balanced posting; NAV sees cash reduction at the same tick | `engine/consultation.ts:246-274`; `engine/scoring.ts:508,635` | SV |
| Accuracy/bias math | `skill = accuracy*briefQuality`; `confidence = clamp(round((skill - bias + (draw-0.5)*0.2)*1000)/1000, 0.3, 1)`. For accountant: accuracy 0.88, bias 0.02, briefQuality∈[0.5,1] → confidence∈[0.32,0.96] | `engine/consultation.ts:232,299-315` | SV |
| No-conflict honesty | `SPECIALISTS.accountant.conflict=false`; the only consumer of `conflict` is the `seek_second_opinion` branch; no loan-selling logic exists for this specialist | `engine/consultation.ts:47,319-323` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Fee is 20,000¢ and engine-owned | SV | `consultation.ts:43,238` |
| Fee not caller-adjustable | SV | fallback schema keys; handler ignores price args |
| Debited once on valid request only | SV | `consultation.ts:224-226,246-274` |
| Insufficient cash rejected with `INSUFFICIENT_FUNDS` (canonical `INSUFFICIENT_CASH`) | SV | `consultation.ts:224-226`; `tool-codes.ts:68,237` |
| Accuracy/bias shape outcome | **Fails** — they shape only `confidence`, which no finance gate reads | SV | `consultation.ts:307-315`; `field-work-resistance.ts:127-153` |
| No-conflict flag honest / standing-neutral | SV | `consultation.ts:47`; no standing consumers (stage 11) |
| Failed/cancelled engagement refunds | **Fails** — no cancel/refund path | SV | `tools/registry/consultation.ts:30-86`; `consultation.ts` has no reversal |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | Cash gate is explicit and specific |
| Executed | Pass | — |
| **Effective** | **Fail** | Reputation/quality numbers do not change state (F-04) |
| Observable/recoverable | Partial | No refund (F-05) |
| Settled/durable | Pass | Fee posts once, balanced |
| Repeatable/economical | Fail | Cost with no benefit |

Related findings: **F-04**, **F-05**, **F-02**.
