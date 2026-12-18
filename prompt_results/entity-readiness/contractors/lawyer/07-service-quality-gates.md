# Stage 7 — Service quality and gates

**Stage verdict: Partial.** The accuracy/bias draw is applied and a low draw really changes a sale outcome, but the suggestion vocabulary is topic-agnostic (legal advice can name crop actions), a `downgraded` verdict changes nothing, the second-opinion path cannot clear the gate, and no `COUNTERPARTY`/`counterpartyKind`/`lienSaleGuard` path consumes lawyer advice.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe; exact per-request draw values are seed-dependent and were not computed.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | Confidence is drawn from the specialist's accuracy, the brief quality, the bias and one seeded draw on `consult.reliability` | source-verified | consultation.ts:614-631 |
| 2 | A low result degrades the reply: confidence < 0.6 forces `seek_second_opinion`, and the verdict becomes `blocked` | source-verified | consultation.ts:635-641, 126-135 |
| 3 | The verdict feeds a real gate at four call sites: `sellFinishedGoodLot`, `sell_forage`, `sell_product`, `sell_direct` | source-verified | markets.ts:178, 775, 1034; market-channels.ts:502 |
| 4 | Only `blocked`/stale change an outcome; `downgraded` is a stored label with no consumer | source-verified | consultation.ts:1369-1376 (only `blocked`); no reader of a `downgraded` branch anywhere |
| 5 | The suggestion set is generic across all specialists: `treat`, `change_plan`, `investigate`, `no_action` | source-verified | consultation.ts:187-192, 635-641 |
| 6 | `consultEnablingTool` maps those suggestions to crop tools regardless of topic: `treat→spray_field`, `change_plan→record_crop_plan`, `investigate→scout_field` | source-verified | consultation.ts:1186-1199 |
| 7 | For a long brief the lawyer's suggestion is `treat`/`change_plan`/`investigate` on 75% of replies (index = floor(draw*4), draw uniform) | source-verified (arithmetic) | consultation.ts:187-192, 635-641 |
| 8 | `resolveSecondOpinion` persists `secondOpinion` but never writes `contractReview`, so a cleared second opinion leaves `contractReviewBlock` unchanged | source-verified | consultation.ts:1084-1177, 1320-1377 |
| 9 | `COUNTERPARTY` has no lawyer key and `counterpartyKind('lawyer')` returns `unknown`; no consultation read exists in negotiation | source-verified | reputation.ts:16-67; negotiation.ts:32-67 |
| 10 | `lienSaleGuard` reads only program applications and collateral ids; lawyer advice cannot release a lien | source-verified | lender.ts:844-871 |
| 11 | No `accuracy`/`bias`-derived error band is published on the reply alert; only `confidence` is | source-verified | consultation.ts:1487-1500; `AlertObservation` observe.ts:2029-2041 |
| 12 | The effective accuracy is discounted by brief length (`0.84*q`, q as low as 0.66) while `status` publishes 0.84 | source-verified | consultation.ts:497, 621; registry/consultation.ts:226-237 |

## Full trace

```
reply draw d = uniform(seed,'consult.reliability',clock.day,`reply:${id}`,0)
skill       = 0.84 * q                                   (q = 0.6 + briefLen/200, clamp 0.5..1)
confidence  = clamp(skill - 0.03 + (d-0.5)*0.2, 0.3, 1)
suggestion  = confidence < 0.6 ? 'seek_second_opinion'
                            : CONFIDENT_CONSULT_SUGGESTIONS[floor(d*4)]
contractReview = confidence < 0.6 || suggestion == 'seek_second_opinion'
                    ? 'blocked' : confidence < 0.75 ? 'downgraded' : 'clear'
gate        = contractReviewBlock(state): stale → CONSULT_STALE
                                         blocked → CONTRACT_REVIEW_REQUIRED
                                         else null
consumers   = sell_forage, sell_product (2 paths), sell_direct
not consumed= sign_marketing_contract, sell_spot, forward settlement, negotiation,
              lender lien release, counterparty classification, buyer terms, disputes
```

## Gate assessment

| Gate | Result |
|---|---|
| Effective | Partial — real at some sale outlets, label-only for `downgraded`, no positive branch. |
| Observable | Partial — confidence/suggestion are visible; the verdict is only in `status`; the error band and effective-accuracy discount are not. |
| Recoverable | Partial — the alert names `resolve_second_opinion`, which cannot clear the gate (LAW-10). |

## Findings

- **LAW-11 (Medium)**.
- **LAW-10 (High)**.
- **LAW-06 (High)**.
- **LAW-08 (High)**.
