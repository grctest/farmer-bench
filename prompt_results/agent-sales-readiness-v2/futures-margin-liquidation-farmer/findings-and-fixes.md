# Findings and fixes — Futures-margin-liquidation farmer

Evidence classes: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Maintenance call uses spot P&L, not the persisted deferred mark | 4,5 | OPEN |
| F-02 | High | Published lens does not open or liquidate a futures position | 8 | OPEN |
| F-03 | Medium | Observation margin-call risk uses a different floor than enforcement | 1 | OPEN |
| F-04 | Medium | Finance system is not the receiver of margin/P&L entries (architectural) | 6 | OPEN |
| F-05 | Low | Stale 4% maintenance comment in `FuturesPosition` doc | 2 | OPEN |
| — | Info (works) | Initial margin, balanced P&L, forced liquidation, NAV margin, caller-price rejection | 3,6,7 | VERIFIED |

---

## F-01 — High — Maintenance uses spot, not the persisted mark
- **Evidence (source-verified):** `markFuturesToMarket` stores `markCents`/`unrealizedCents` from `futuresMarkPriceCents` (`market-system.ts:1412-1443`), but `enforceFuturesMaintenance` recomputes with `marketPrice` (`:988-994`).
- **Effect:** Forced liquidation can trigger on a different number than the displayed P&L for a deferred hedge.
- **Fix:** Reuse the nightly mark in all three futures paths (mark, enforce, observe).
- **Stage docs:** [stage-4-mark-to-market.md](stage-4-mark-to-market.md), [stage-5-maintenance.md](stage-5-maintenance.md)

## F-02 — High — Published lens does not exercise margin mechanics
- **Evidence (source-verified + committed-artifact):** `marketLens('futures-margin-liquidation-farmer','market.corn price',550,300)` + `sell_spot`; artifact +14,949c `pass:true`, no proxy flag.
- **Effect:** Unbalanced or dead margin mechanics pass the gate.
- **Fix:** Add a margin-led paired counterfactual and flag proxy lanes.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-03 — Medium — Observation risk floor differs from enforcement
- **Evidence (source-verified):** observation uses `entryPriceCents × qty × 6%` (`observe-views.ts:711-714`) vs enforcement `futuresMaintenanceFloorCents(state, position, mark)` = live mark × 6% × standing factor (`market-system.ts:968-977`).
- **Effect:** `marginCallRisk` can be false or misleading.
- **Fix:** Call `futuresMaintenanceFloorCents` from the observation with the same mark and state.
- **Stage doc:** [stage-1-orientation.md](stage-1-orientation.md)

## F-04 — Medium — Finance system not the named receiver
- **Evidence (source-verified):** market-system posts directly to ledger and resyncs cash (`:1000-1012,1498-1510`); `createFinanceSystem` has no market-entry pass.
- **Effect:** Prompt's architecture claim not literal, though ledger balance holds.
- **Fix:** Document ledger as authority or add a non-reposting finance hook.
- **Stage doc:** [stage-6-cash-balance.md](stage-6-cash-balance.md)

## F-05 — Low — Stale maintenance comment
- **Evidence (source-verified):** `markets.ts:65` says 4%; `:95` defines 0.06.
- **Fix:** Correct the comment.
- **Stage doc:** [stage-2-position-shape.md](stage-2-position-shape.md)

## Info (works) — Core settlement mechanics live
- **Evidence (runtime-probed):** balanced entries for profit and loss-beyond-margin; `buy_futures` debits 8%; exit uses engine mark; NAV margin bucket present.
- **Fix:** Preserve while fixing F-01/F-03.

## Now-fixed / removed since the prior sweep
- Prior "no position/margin view in Observation" is RESOLVED: `marketPositions.futures` slice exists (`observe-views.ts:693-731`). Replaced by F-03 (floor mismatch), not the old absence claim.
- Balanced P&L / liquidation claims re-verified; no regression.

## Recommended fix order
1. F-01 single mark → 2. F-02 lens proxy → 3. F-03 observation floor → 4. F-04 architecture disclosure → 5. F-05 comment.
