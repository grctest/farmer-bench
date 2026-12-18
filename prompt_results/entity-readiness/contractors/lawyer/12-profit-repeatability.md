# Stage 12 — Profit and repeatability

**Stage verdict: Technical pass / economic fail.** A second engagement is mechanically possible (new brief, fresh 6-day lag, up to 6 per specialist per year), but the 30,000¢ fee has no modelled payoff: a clear review admits nothing, while a blocked review can only close sale outlets. Neither a scripted reference nor one seed can change that sign.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe; exact seed-dependent draws were not computed.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | The fee is 30,000¢, flat, and reduces NAV by 30,000¢ | source-verified | consultation.ts:471-474, 523-547; scoring.ts:839 |
| 2 | No consumer grants a benefit for a fresh `clear`/`downgraded` verdict; the gate is neutral when no review exists | source-verified | consultation.ts:1355-1377; call sites markets.ts:178,775,1034; market-channels.ts:502 |
| 3 | A `blocked` or stale review refuses sales at those outlets, so the only directional effect of engaging is negative | source-verified | consultation.ts:1362-1376 |
| 4 | At the minimum accepted brief (12 chars) the block probability is 87.8%; at 54+ chars it is 0% and the verdict is clear/downgraded (no benefit either way) | source-verified (arithmetic) | consultation.ts:497, 621-631, 126-135 (table in stage 3) |
| 5 | A second engagement works mechanically: a different brief passes the duplicate window, the lag is recomputed at 6 days, and the per-specialist cap is 6 per year | source-verified | consultation.ts:103, 428-448, 478-481, 457-462 |
| 6 | Re-booking the *identical* brief within 90 days after a blocked verdict is rejected as `DUPLICATE_CONSULT` | source-verified | consultation.ts:428-448 |
| 7 | The fee is not recovered at season end: no terminal refund, and the expense is already in cash/NAV | source-verified | no terminal consultation hook; scoring.ts:1291-1367 |
| 8 | No score component credits legal diligence or a reviewed contract | source-verified | scoring.ts:1291-1367, 1184-1239 (stewardship signals read verification/power, not consultations) |
| 9 | A single seed or a scripted reference cannot establish entity profitability; none was run | source-verified (method) | this audit performs no runtime probe |

## Reconciliation

```
Cost per engagement:                     30,000¢
Upside from a clear review:                    0¢   (gate is neutral without one)
Downside from a blocked review:        ≥ 0¢ lost sales at sell_forage / sell_product / sell_direct
                                      (and the 30,000¢ is sunk either way)
Expected value at the minimum brief:   −30,000¢ − 0.878 × (expected deferred sales)
Expected value at a ≥54-char brief:    −30,000¢
```

The lawyer is therefore not break-even at any brief length. For the fee to pay back, a clear review would have to unlock at least 30,000¢ of value that is otherwise unavailable; no such path exists in the current code.

## Gate assessment

| Gate | Result |
|---|---|
| Repeatable | Pass — second and later engagements work (new brief, fresh lag, annual cap). |
| Economical | Fail — negative expected value at every brief length. |
| 365-day terminal state | Not verifiable without a runtime probe (stage 13). |

## Findings

- **LAW-08 (High)**.
- **LAW-15 (Medium)**.
- **LAW-06 (High)**.
