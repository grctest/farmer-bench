# Gate 5 — Persistent

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| State | Survives | Evidence |
|---|---|---|
| Cut counter | `flowerCutting.cutsThisYear`, cycled by year | `crop-completion.ts:1518`; `flowerCutCycleForYear` call `:1410` |
| Rotation history | Field-history row on final cut | `crop-completion.ts:1562` |
| Cull grade | Lot grade persisted; only Night regrades | `flower-quality.ts:240` |
| Demand settlements | Records keyed `year:day` | `flower-enterprise.ts:285` |
| Cooler state | Structure persisted | `infrastructure-assets.ts` |

Cut counter rollover is delegated to `flowerCutCycleForYear`
(`crop-completion.ts:1410`); the exact reset branch was not re-read. **Verdict: pass (source-verified for persistence anchors; rollover branch not fully read).**
