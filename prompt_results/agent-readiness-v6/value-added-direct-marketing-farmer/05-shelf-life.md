# 5 Shelf life — Fully functional at source level (source-verified)

| Mechanism | Evidence |
|---|---|
| Night caller | `engine/labor-system.ts:831-832` `advanceProcessingNight` + `advancePostharvestNight` inside `runNightDomainPasses`; owner-only farms reach it (`:922-938` state.labour undefined → still runs Night passes) and hired-labour path (`:1425`) — so "owner-only" claim verified |
| Value-added expiry | `advanceProcessingNight` (`value-added-processing.ts:919`): expired = not spoiled ∧ now ≥ produced+shelfLifeDays; one-time 60% haircut (`SHELF_LIFE_SPOILAGE_SHARE`), cash-neutral ledger losses-debit/inventory-credit write-down (`:948`) — prompt-note fix verified; `batch.spoiled=true` prevents re-haircut; inactive batches pruned via `activeProcessingBatches` |
| Postharvest expiry | `advancePostharvestNight` (`postharvest.ts:651`): same pattern for `gradedSpoiled`, 7-day dated life, one write-down |
| Sale gate on spoiled | `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` when `batch.spoiled` (`:442`, type `FinishedGoodSaleBlockWithSpoilage:39`); `gradedLotSaleGate` returns `EXPIRED_PRODUCT` when `gradedSpoiled` (`:350`). Enforced by sell_product, sell_direct, specialty, limit-Night (see 06) |
| Disposal recovery | `disposeExpiredFinishedGood` (`:997`): requires spoiled batch, posts once-keyed losses (book value + `LOT_DISPOSAL_COST_CENTS`) / inventory / cash, removes lot+batch, frees capacity; tool `dispose_expired_finished_good` order 146.3 |
| Observability | `get_value_added_status` spoiled⇒revenue 0 + enablingTool; `valueAddedAlerts` spoiled + pending-expiry (`observe-alerts.ts:1961`); `get_postharvest_status` graded age/spoiled |

Spoiled goods remain in inventory (observable, unsellable at gated outlets)
until disposed — no silent deletion traced. Double-haircut prevented by
`spoiled`/`gradedSpoiled` flags. Storage-condition effects on finished goods:
none traced beyond dated shelf life (no temperature gate in
advanceProcessingNight) — Low/advisory.
