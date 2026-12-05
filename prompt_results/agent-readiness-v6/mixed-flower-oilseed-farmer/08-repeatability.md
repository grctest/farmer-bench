# 95 Stage 8 — Repeatability

| Gate | Evidence |
|---|---|
| Flower repeat | Persisted `FlowerCuttingState.cutsThisYear` (`flower-contract.ts:150-157`); non-final cut resets stand to `planted`, GDD 0, quality 1 (`crop-completion.ts:1526-1544`); final cut clears stand + once-per-year history (`:1514-1525`). Year rollover replay guard `assertFlowerCutRolloverReplay` (referenced `lat.md/crops.md:93`). |
| Oilseed repeat | Annual season crop; harvest Oct–Nov window (`sunflower.json:45-58`); rotation penalty after sunflower years via `ROTATION_INTERVAL_YEARS.sunflower=2`. |
| Invariants | Flower stand without cut ledger rejected (`invariants.ts:1042-1075`); duplicate lot ids rejected (`invariants.ts:1275-1278`); whole-field flower lot ids embed unique work-order id (`FL-${order.id}`), so year-2 repeats cannot collide on that path. |
| Boundary | History bounded to last 4 seasons (`field-history.ts:33`) — a 5-year rotation memory is truncated by design (disclosed). |

**Stage verdict: Functional (source)** for repeat cycles; terminal 365-day settlement not probed at runtime.
