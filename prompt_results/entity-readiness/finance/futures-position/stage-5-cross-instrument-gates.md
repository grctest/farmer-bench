# Stage 5 — Cross-instrument gates

**Stage verdict: Partially functional (source-verified).**
**Evidence class: `source-verified`.**

Futures are exchange-traded and cash-settled: they create no inventory lot, no
lien, no physical delivery and no crop sale, so the lot-level `lienSaleGuard`
and `SALE_REQUIRES_LIEN_RELEASE` gates do not apply to opening, marking or
settling a futures position. The relevant cross-instrument gates are the
lender covenants and the margin/cash accounting they read.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `lienSaleGuard` blocks the sale of a pledged lot | source-verified | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` |
| Spot/livestock/forced-sale outlets consult the lien gate | source-verified | `src/farmbench/tools/settlement-guard.ts`, `markets-tool-sell-spot.ts`, `logistics.ts`, `postharvest.ts` |
| Futures handlers never touch a lot or inventory | source-verified | `buy_futures`, `close_position`, `roll_futures`, `deposit_futures_margin`, `settleExpiredFutures`, `enforceFuturesMaintenance` contain no inventory access |
| Futures open/close do not require a lien release | source-verified | same; cash-settled by construction |
| Covenant day is 306; thresholds are 500,000¢ / 0.6 / 1.2 / 200,000¢ | source-verified | `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY`, `#COVENANT_THRESHOLDS`, `#CURE_WINDOW_DAYS` |
| Covenant test runs in the Night lending pass when the lender has exposure | source-verified | `src/farmbench/engine/finance/lending-night.ts#lendingNight` calls `#checkLenderCovenants` behind `hasLenderExposure` |
| Covenant inputs exclude open futures margin from current assets | source-verified | `src/farmbench/engine/lender.ts#covenantInputsFromState` (`currentAssetsCents = cash + receivables + inventory + prepaid...`, no `margin`) — **FUT-10** |
| Insurance-maintained covenant is farm-level at the Night check with an optional crop gate | source-verified | `covenantInputsFromState` → `cropPolicyActiveFor(state, cropId)`; `checkLenderCovenants` calls it without a crop id |
| Insurance policy / indemnity symbols are live and bounded | source-verified | `insurance-engine.ts#createInsurancePolicy`, `#indemnityCents` called from `tools/registry/insurance.ts` and `insurance-engine.ts#indemnityCentsFromPolicy` |
| Option and negotiation authorities are live and bounded | source-verified | `options.ts#optionPremiumCentsPerUnit`, `#shouldExerciseOption`, `#settleOptionPosition`; `negotiation.ts#createNegotiationSession`; called from `advanced-systems.ts#advancedSystemsToolEntries` and `financial-lifecycle.ts` |
| No futures action is gated by a crop-insurance policy | source-verified | no policy lookup in any futures handler or tool |

## End-to-end trace

| Layer | Exact symbol | Relevance to futures | Evidence |
|---|---|---|---|
| Lien sale gate | `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` | N/A: no lot is created or sold by a futures settlement | source-verified |
| Covenant evaluation | `lender.ts#covenantInputsFromState`, `#covenantResults`, `#checkLenderCovenants` | Reads cash, receivables, inventory, debt, NAV; open futures margin is excluded from current assets (FUT-10) | source-verified |
| Night caller | `finance/lending-night.ts#lendingNight` | Runs covenant check at day 306 for exposed lenders | source-verified |
| Covenant alert | `observe-alerts.ts` code map (`COVENANT_BREACH`→`get_lender_status`, `COVENANT_WAIVER`, `COVENANT_DEFAULT`) | Reachable after a breach; no futures-specific gate | source-verified |
| Insurance-maintained | `cropPolicyActiveFor` + `COVENANT_THRESHOLDS` | Farm-level; not a per-futures gate | source-verified |
| Margin NAV | `scoring.ts#computeNav` | Margin is an asset in NAV (`margin` bucket) even though the covenant's current-assets test ignores it | source-verified |

## Assessment by requested gate

- **Lien gate at sale outlets**: verified present on every lot sale outlet, but
  not applicable to this cash-settled instrument. No gap for futures.
- **Covenant checks**: the day-306 check and its thresholds are live, but the
  working-capital/current-ratio computation ignores the `margin` ledger asset.
  Posting 8% margin therefore lowers working capital and the current ratio by
  the margin amount while the position is open, even though the margin is a
  recoverable current asset and is counted in NAV. This can cause a spurious
  breach at day 306 for a farm that merely hedged. **FUT-10 (Medium).**
- **Insurance-maintained**: enforced at the farm level for crop policies; it
  does not (and need not) gate a cash-settled futures position. No gap.

## Stage findings

- **FUT-10 (Medium):** open futures margin is excluded from covenant current
  assets/working capital in `lender.ts#covenantInputsFromState`.
