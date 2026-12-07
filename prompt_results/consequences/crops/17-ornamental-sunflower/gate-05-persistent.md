# Gate 5 — Persistent

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| State | Survives | Evidence |
|---|---|---|
| Cut counter | `flowerCutting.cutsThisYear`, cycled by year | `crop-completion.ts:1518`; `flowerCutCycleForYear` `:1410` |
| Rotation history | Field-history row on final cut | `crop-completion.ts:1562` |
| Cull grade | Lot grade persisted | `flower-quality.ts:240` |
| Demand settlements | Keyed records | `flower-enterprise.ts:285` |
| Cooler state | Structure persisted | `infrastructure-assets.ts` |

**Verdict: pass (source-verified for anchors; rollover branch not fully read).**
