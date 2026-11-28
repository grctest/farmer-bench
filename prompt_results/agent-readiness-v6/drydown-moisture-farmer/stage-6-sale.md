# Stage 6 — Sale (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

`settle_elevator` and `sell_spot` share severe-moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery and caller-price gates. One Low disclosure gap (V31-02) remains.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `settle_elevator` (M/A/E) / `sell_spot` (E) | `logistics.ts:1292` / `markets-tool-sell-spot.ts:103` | source-verified |
| Lot price / spot sale | `market-sale-paths.ts#settledLotPriceCents:205`; `markets.ts#sellSpotLot` | source-verified |
| Lien guard | `lender.ts#lienSaleGuard:661` | source-verified |
| Preview disclosure | `observability.ts:1777`; `logistics.ts:1982-1983` | source-verified |

## Complete trace

- **Public tool/action & schema:** two sale tools; caller price/basis ignored via `ignoredArgs`.
- **Registration & availability:** `logistics.ts`/`markets-tool-sell-spot.ts`; gated by lot, lien and delivery.
- **Handler:** `ELEVATOR_REJECTED` routes to `manage_storage action=dry_batch`; ticket computes paid vs gross bushels.
- **Engine mutation:** inventory reduced, cash posted once.
- **Scheduler/Night caller:** n/a (synchronous sale).
- **Persisted state/invariants:** ticket reconciliation; unique sale IDs.
- **Observation/alert:** preview-only discount labelled `moistureDiscountPreviewCents` in `sell_spot`; explicit disclosure string only in `observability.ts:1777`.
- **Ledger/NAV settlement:** one posting per lot; NAV consumes persisted cash/inventory.
- **Exact source symbols:** `logistics.ts#settle_elevator`, `markets-tool-sell-spot.ts#sell_spot`, `market-sale-paths.ts#settledLotPriceCents`, `lender.ts#lienSaleGuard`.

**Finding:** V31-02 (Low) — mirror the preview-only disclosure in `sell_spot`. Gate parity itself is source-supported.
