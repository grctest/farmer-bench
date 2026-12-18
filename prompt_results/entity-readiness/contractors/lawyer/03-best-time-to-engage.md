# Stage 3 — Best time to engage

**Stage verdict: Partial.** The lag is published and the freshness window is enforced, but there is no moment with positive expected value: the only non-blocking outcomes change nothing, and a blocking outcome can only close sale outlets.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | Lawyer lag is 6 days, the longest of the six specialists; the reply day is `clock + 6` on the fixed 365-day calendar | source-verified | consultation.ts:69-76, 478-481; info-state.ts:320-329 |
| 2 | The lag and fee are visible before committing through `status` and the tool description | source-verified | registry/consultation.ts:164-165, 226-237 |
| 3 | Advice remains usable for 90 days after arrival; `expires = arrival + STALE_ADVICE_DAYS` | source-verified | consultation.ts:107, 498, 520-521 |
| 4 | Freshness is enforced by the gate: stale review returns `CONSULT_STALE` with `enablingTool: manage_consultation` | source-verified | consultation.ts:1207-1239, 1355-1377 |
| 5 | The advice delivered in time is read by a negotiation path | source-verified (negative) | No consultation read in `engine/negotiation.ts` or `registry/advanced-systems-negotiation.ts` |
| 6 | The advice is bound to known counterparty/terms: the request has no contract, counterparty or terms argument | source-verified | registry/consultation.ts:67-163; consultation.ts:213-261 |
| 7 | The brief's *content* is never parsed; only trimmed length feeds `briefQuality` | source-verified | consultation.ts:412-415, 495-497 |

### Source-derived quality arithmetic (seed-independent)

From `briefQuality q = clamp(0.6 + L/200, 0.5, 1)` and `confidence c = clamp(0.84q − 0.13 + 0.2d, 0.3, 1)` with draw `d ∈ [0,1)` (consultation.ts:497, 621-631; `contractReviewVerdict` :126-135):

| Brief length `L` (trimmed chars) | `q` | `P(blocked)` | `P(clear)` | Consequence |
|---|---|---|---|---|
| 12 (`MIN_BRIEF_CHARS`) | 0.66 | **87.8%** | 0% | Almost always a blocked verdict → gated sales close |
| 30 | 0.75 | 50% | 0% | Coin-flip block, never clear |
| 41 | 0.805 | 26.9% | 0% | Block still common, never clear |
| 42 | 0.81 | 24.8% | 0.2% | Clear becomes possible only at the extreme top draw |
| 53 | 0.865 | 1.7% | 23.3% | Rare block |
| **54** | 0.87 | **0%** | 25.4% | Block impossible |
| 80+ | 1.0 | 0% | 80% | 20% downgraded, 80% clear |

The tool accepts a 12-character brief, but a brief below 42 characters can never produce a `clear` verdict, and one below 54 can produce a `blocked` verdict. None of this is published; only the resulting `briefQuality` is shown after booking.

## Full trace

1. **Discover the lag** → `manage_consultation action=status` (`registry/consultation.ts:226-237`) or the description (`:164-165`) publishes `lagDays: 6`.
2. **Book** → `requestConsultation` (`consultation.ts:367`) computes `arrival = addInfoDays({clock}, 6)` (`:478-481`) and refuses a cross-year arrival (`:482-494`).
3. **Wait** → `advanceConsultationNight` runs in the Night finance pass (`finance-system.ts:184`) and resolves when `now >= arrival` (`consultation.ts:600-611`).
4. **Consume** → `contractReviewFor` selects the latest resolved contract-topic reply (`:1320-1347`); the gate is checked by `sell_forage`/`sell_product`/`sell_direct` (`markets.ts:775,1034`; `market-channels.ts:502`).
5. **Best practice in the modelled world** → engage with terms known: impossible, because there is no terms input. Engage early enough that the reply resolves before the sale: yes, mechanically. But because a fresh `clear` review is neutral and only a block changes anything, the expected value is negative at any day (stage 12).

## Gate assessment

| Gate | Result |
|---|---|
| Reachable | Pass — bookable day 1 in M/A/E. |
| Effective | Partial — the verdict gates only some outlets and only negatively. |
| Observable | Partial — lag and brief quality are visible; the effective accuracy discount and the block probability are not. |
| Recoverable | Partial — a stale review is recovered by rebooking (subject to the duplicate-brief rule, LAW-15). |

## Findings

- **LAW-08 (High)** — hidden brief-length sensitivity; no contract input; one-sided economics.
- **LAW-15 (Medium)** — horizon/duplicate-brief traps in the rebooking window.
- **LAW-12 (Medium)** — no stale-advice alert for the lawyer.
