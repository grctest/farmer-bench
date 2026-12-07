# Gate 2 — Immediate and stateful

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Failure | Immediate persisted effect | Evidence |
|---|---|---|
| Missed irrigation/N | Lower `cumulativeQuality` / yield potential | `agronomy.ts` daily quality product |
| Cut in window | Bunch lot `FL-<orderId>` minted, cut counter +1 | `crop-completion.ts:1537`, `:1518` |
| Final cut | Stand cleared, history row written | `crop-completion.ts:1560` |
| Non-final cut | GDD/quality reset for regrowth | `crop-completion.ts:1577` |
| No cooler | Order queued, `pausedReason = COOLING_REQUIRED_CODE`, stand intact | `crop-completion.ts:1447` |
| Warm hold | `advanceFlowerQuality` lowers vase life, turgor, raises damage, may drop grade | `flower-quality.ts:153` |
| Florist settlement | Inventory reduced, cash posted, settlement record keyed | `flower-enterprise.ts:285` |

All effects mutate persisted state. **Verdict: pass (source-verified).**
