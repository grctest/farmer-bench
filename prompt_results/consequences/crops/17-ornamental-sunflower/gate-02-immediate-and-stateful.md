# Gate 2 — Immediate and stateful

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Failure | Immediate persisted effect | Evidence |
|---|---|---|
| Missed hive/water/N | Lower cumulative quality / yield potential | `agronomy.ts` daily quality product; `bees.ts:646` |
| In-window cut | Bunch lot minted, cut counter +1 | `crop-completion.ts:1537`, `:1518` |
| Final cut | Stand cleared, history row | `crop-completion.ts:1560` |
| No cooler | Order queued, `COOLING_REQUIRED_CODE`, stand intact | `crop-completion.ts:1447` |
| Warm hold | Vase life/turgor down, grade cascade | `flower-quality.ts:153` |
| Florist settlement | Inventory reduced, cash posted, record keyed | `flower-enterprise.ts:285` |

All effects mutate persisted state. **Verdict: pass (source-verified).**
