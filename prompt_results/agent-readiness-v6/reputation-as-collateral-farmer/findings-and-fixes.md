# 114 — Findings and fixes (ranked)

Runtime NOT re-probed. Regressions are **proposed** (not run).

## REP-01 — Medium (prompt still-open, REPRODUCED): consultation fee discount is vet-only

- **Evidence (source-verified):** `requestConsultation` computes
  `feeMultiplier = specialistId === 'vet' ? reputationServiceFeeMultiplier(vetScore) : 1`
  (`engine/consultation.ts:402-407`), while the same module publishes
  `nutritionistConsultStanding` and `cropConsultantStanding` multipliers
  (`:1541-1567`) and credits +1 reputation per booking for those specialists
  (`:486-509`). At score 100 a nutritionist booking charges the full 12,000c
  instead of the implied 11,400c; agronomist 15,000c instead of 14,250c.
- **Exact fix:** in `engine/consultation.ts#requestConsultation`, map
  specialist → counterparty key (`vet→COUNTERPARTY.vet`,
  `nutritionist→COUNTERPARTY.nutritionist`,
  `agronomist→COUNTERPARTY.agronomist`) and apply
  `reputationServiceFeeMultiplier(getReputationScore(state, key))` for those
  three (leave accountant/lawyer/union_rep at 1 — no published score), echoing
  `feeMultiplier` in the result data. Mirror the same rule in
  `vetConsultStanding`-style status reads so quote = charge.
- **Proposed + regression:** nutritionist score 100 → booking posts 11,400c
  to `professional_fees`, cash debited once, score +1 after booking.
- **Proposed − regression:** nutritionist score 0 → booking posts 12,600c
  (1.05×); neutral 50 → exactly 12,000c (golden-path unchanged).

## REP-02 — Medium: split-sale reputation farming (no cap/once-key)

- **Evidence (source-verified):** `recordSaleReputation` grants +1/+2 per
  call by that call's revenue (`reputation.ts:261-262`); every sale tool
  calls `recordBuyerSale` once per invocation (spot
  `markets-tool-sell-spot.ts:696`, elevator `logistics.ts:1880`, direct
  `market-channels.ts:1002,1173`). No per-day cap, per-lot key, or
  diminishing return exists in `adjustReputation` (`reputation.ts:234-252`).
  25 small sales ≈ +25 points (price +2.5%) with no economic substance.
- **Exact fix:** in `engine/reputation.ts#recordSaleReputation`, make the
  gain revenue-proportional with a per-counterparty per-absolute-day cap
  (stamp last-gain day + granted-today on the counterparty record), e.g.
  `gain = min(2, floor(revenueCents / 100_000))` and at most +2/day/buyer
  unless the sale exceeds the old 50,000c threshold in a single lot.
  Alternatively key the credit once per settled lot id.
- **Proposed + regression:** one 200,000c single-lot sale → +2 once (unchanged).
- **Proposed − regression:** 25 sales of 1 bu same day/buyer → total gain
  ≤ daily cap (not +25); next-day sale credits again.

## REP-03 — Medium: elevator settlement double-applies reputation, drops regulator factor

- **Evidence (source-verified):** `settle_elevator` passes
  `counterpartyScore: buyerScore` into `settledLotPriceCents` (applies
  `reputationPriceMultiplier`, `market-sale-paths.ts:543`) and then applies
  `applyReputationTermsToSettlement` (`reputationTermsMultiplier`,
  `logistics.ts:1738-1745`, `elevator.ts:1343-1354`) — stack 1.155 at score
  100, contradicting "reputation applies once per ticket"
  (`lat.md/finance.md:79`). Neither spot nor elevator settlement passes the
  regulator-inclusive `getBuyerStanding.priceMultiplier` that the quote
  (`market-system.ts:1316-1317`) and observation (`observe-views.ts:802-805`)
  publish; divergence up to ±1.25% (regulator) plus the terms stack.
- **Exact fix:** in `tools/registry/logistics.ts` settle path, choose one
  authority: either drop `counterpartyScore` from the `settledLotPriceCents`
  call (keep terms) or drop `applyReputationTermsToSettlement` (keep price),
  and in both `sell_spot` and `settle_elevator` pass
  `getBuyerStanding(...).priceMultiplier` explicitly (add a
  `counterpartyPriceMultiplier` input to `settledLotPriceCents`) so quote =
  settlement. Report the applied multiplier in result data.
- **Proposed + regression:** score 100 / regulator 50 elevator sale → cash =
  quote × quantity ± line items, single multiplier visible in result.
- **Proposed − regression:** regulator score 0, buyer score 100 → settlement
  reflects the 0.9875 factor (quote == cash), not 1.155×.

## REP-04 — Low: appeal evidence not buyer-bound; unconditional enabling hint

- **Evidence (source-verified):** `buyerStandingBlock` always returns
  `enablingTool:'appeal_contract_default'` (`buyer-standing.ts:148-155`),
  but the appeal tool requires a `blacklistedBuyers` list entry
  (`market-channels.ts:226-235`) — score-only blacklists (<15) are refused
  remediation. `appealEvidenceSatisfied` accepts **any** buyer's
  `buyer_default:` marker or a safety-inspection marker for **any** appeal
  (`marketing-contracts.ts:173-188`), and the handler sets `granted = true`
  unconditionally after drawing an unused random (`market-channels.ts:
  256-270`) — the fee (25,000c) is the only real gate.
- **Exact fix:** in `buyerStandingBlock`, return the appeal hint only when
  the buyer is in `blacklistedBuyers`, else a score-recovery hint
  (`sell_spot`/`get_reputation`); in `appealEvidenceSatisfied`, require a
  `buyer_default:<contractId>` marker whose contract's buyer equals the
  appealed buyer (join via `state.market.contracts` + `buyerDefaultKey`,
  cf. `clearBuyerDefaultMarkers:300-312`); remove the unused draw or use it
  (delete `reviewDraw` from result if unused).
- **Proposed + regression:** buyer blacklisted by own default + own marker →
  appeal granted, list/markers/score restored as today.
- **Proposed − regression:** buyer B blacklisted, only buyer A's marker on
  file → `APPEAL_DENIED`, fee not charged; score<15-only buyer → block hint
  is not `appeal_contract_default`.
