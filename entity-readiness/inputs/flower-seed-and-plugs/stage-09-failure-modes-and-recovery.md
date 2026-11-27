# Stage 9 — Failure modes and recovery

**Gate result:** Exposed ✓ (generic guards) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-04, SEED-10).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/error-model.md`, `lat.md/events-markets.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Unknown SKU / bad quantity rejected by `placeInputOrder` | `input-market.ts#placeInputOrder:553-559` | source-verified | Recoverable ✓ (generic) |
| Stock cap, supplier standing, strike and shock rationing return `STOCK_OUT` | `input-market.ts:609-680` | source-verified | Recoverable ✓ (generic) |
| `cancelInputOrder` refunds/forfeits deposit without minting inventory | `input-market.ts#cancelInputOrder:334-447` | source-verified | Recoverable ✓ (generic) |
| `requireSeedInventoryForPlantOrder` returns `INSUFFICIENT_INVENTORY` with enabling tool | `input-market.ts:1324-1336` | source-verified | Recoverable ✓ (generic) |
| `refugeOrderGate` emits `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` | `input-market.ts:1217-1229` | source-verified | Recoverable ✓ (generic) |
| Duplicate delivery lot id throws before ledger write | `input-market.ts:971-980` | source-verified | Settled ✓ (generic) |
| Caller `seedLotId` bypasses wrong-crop check | `input-market.ts#seedLotsForPlantOrder:1267` | source-verified | **Recoverable ✗** (SEED-04) |
| No flower-specific codes for wrong crop/plug/seed mismatch | `input-market.ts` (error codes) | source-verified | Recoverable ✗ (SEED-10) |

## Full trace

- **Public tool / action + schema.** `order_input`, `cancel_input_order`, `plant_field`; validation at `runner/tool-validation.ts:39`, dispatcher rollback at `runner/dispatcher.ts#invokeTool:832`, `#invokeBatch:1606`.
- **Registration / availability predicate.** `registry.ts:714`; flower orders cannot be created at all, so none of the specific guards can fire for a flower SKU.
- **Handler.** `placeInputOrder:532` returns typed codes; `cancelInputOrder:334`; `requireSeedInventoryForPlantOrder:1297`; `deliverDueInputOrders:976`.
- **Engine mutation.** Generic rejects are non-destructive; the caller-lot path (`:1267`) can accept a wrong-crop lot without mutation of the identity check — a latent exploit once flower lots exist.
- **Scheduler / Night caller.** `tick.ts:26-43`; `deliverDueInputOrders` in Morning tick.
- **Persisted state and invariants.** `state.inventory`, `state.scheduled`, consumed work-order ids; `assertStateInvariants:102`.
- **Observation / alert.** Generic enabling tools; no flower-specific rejection notice.
- **Ledger / NAV settlement.** Generic rejects post no cash; no flower posting.
- **Exact symbols.** `input-market.ts:334,553,609,971,1178,1255,1267,1297,1324`; `dispatcher.ts:832,1606`; `state/invariants.ts:102`.

## Defects

SEED-04 (High): wrong-crop lot bypass. SEED-10 (Medium): no flower-specific rejection codes.
