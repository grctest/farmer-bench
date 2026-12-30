# Stage 5 — Cross-instrument gates

Scope from section 3.5: `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, covenant checks (`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢), and `insurance_maintained` gate the instrument at every relevant sale or payment outlet.

## Evidence matrix

| Gate | Trace (exact symbol) | Applied to forward contract? | Evidence class |
|---|---|---|---|
| Pledged-lot lien | `src/farmbench/engine/lender.ts#lienSaleGuard` + `#lienSaleStatusForLot` (shared `SALE_REQUIRES_LIEN_RELEASE` / `pay_off_lien` / `release_lien`) | **Yes**, per inventory lot in `settleDueForwardContracts`; blocked lots are skipped, counted as shortfall, and the `CONTRACT_DEFAULT` notice surfaces `enablingTool: 'pay_off_lien'` | source-verified |
| Shared tool-layer lot guard | `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` (food safety, graded hold, byproduct, lien, consent) | **No** — the engine path calls `sellSpotLot` directly, which only applies the graded-lot gate; quarantine/feed-safety hold, byproduct and contract-review gates are not applied (FWD-09) | source-verified |
| Covenant evaluation | `src/farmbench/engine/lender.ts#checkLenderCovenants` called from `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (finance tick, every Night) | **Indirectly only.** Forward signing/delivery never queries covenants; the consequence of the `no_collateral_sale_without_consent` breach is the pledged-lot lien block above | source-verified |
| Covenant day & thresholds | `COVENANT_CHECK_DAY = 306`; `COVENANT_THRESHOLDS` = min working capital 500,000¢, max debt-to-NAV 0.6, min current ratio 1.2, capex cap 200,000¢; `CURE_WINDOW_DAYS` → cure-by 313 | Applied at the farm-level Night check (waiver fee, spread step-up, default after cure window) | source-verified |
| `insurance_maintained` | `lender.ts#covenantInputsFromState` → `cropPolicyActiveFor(state)` (farm-level; any active crop policy); per-crop gate only where a sale names the crop | **Not applied** on forward signing/settlement; it is a farm-level covenant input only. A breach does not block delivery | source-verified |
| Covenant observation | `src/farmbench/engine/observe.ts#lenderObservation` publishes `openCovenantBreaches`, pledged collateral, payoff/release readiness | Visible to the agent through observation and `get_lender_status` | source-verified |
| Sale outlets parity | `sell_spot` (`markets-tool-sell-spot.ts`), `settle_elevator` (`logistics.ts`), `sell_direct`/etc. call `lotSettlementGuard`; forward delivery calls `sellSpotLot` + `lienSaleGuard` | Partial parity: lien and graded gates are shared; food-safety/quarantine and contract-review gates are not | source-verified |

## Full trace

1. **Lien at delivery.** `settleDueForwardContracts` calls `lienSaleGuard(applications, lot.id)`. For a pledged lot without a recorded release it increments `lienBlockedQuantity`, skips the lot, and the remaining quantity becomes `shortfallQuantity`; the shortfall buyback is posted and the `CONTRACT_DEFAULT` notice includes `enablingTool: 'pay_off_lien'`. The `SALE_REQUIRES_LIEN_RELEASE` code is registered in `core/errors.ts` and `tools/tool-codes.ts` and is returned by `lotSettlementGuard` for other outlets.
2. **Graded lots.** `sellSpotLot` throws `ToolInputError` for `EXPIRED_PRODUCT` / `WITHDRAWAL_ACTIVE`; the forward loop catches `ToolInputError`, skips the lot and lets it count as shortfall. Ledger faults rethrow.
3. **Covenants.** `covenantsNight` in `finance/lending-night.ts` calls `checkLenderCovenants` at the farm level (day 306, plus day 275 marker refresh) and prices breaches via `covenantRemedy` (waiver fee 25,000¢, cure-by 313, rate step-up). Forward delivery does not call it, so a covenant breach never blocks or prices an individual contract; the only contract-side consequence is via pledged collateral (lien).
4. **Insurance-maintained.** `insurance_maintained` is a farm-level boolean derived from `cropPolicyActiveFor(state)`. The forward path never calls `cropPolicyActiveFor`, so an insurance lapse cannot block delivery; it only surfaces through the day-306 covenant evaluation.
5. **Where the forward path is weaker than the tool outlets.** `sell_spot` applies `lotSettlementGuard` (food-safety quarantine, feed-safety assay hold, byproduct gate, lien, optional contract-review consent). `settleDueForwardContracts` applies only the lien check and `sellSpotLot`'s graded-lot check. A quarantined/feed-safety-held lot can therefore be delivered to a forward buyer and paid, whereas the same lot is blocked at `sell_spot`.

## Gate result

**Partially functional (source-verified).** The lien gate and its enabling tool work at delivery; covenant and insurance-maintained gates are farm-level only (documented by design, not blocking the contract). The shared lot-settlement gate is not applied to forward delivery (FWD-09).

## Findings touching this stage

- **FWD-09 (Medium):** `settleDueForwardContracts` bypasses `lotSettlementGuard`; add the missing food-safety/byproduct/consent checks (or route the lot gate through an engine helper) so the forward outlet cannot sell a quarantined lot.
