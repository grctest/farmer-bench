# 103 Stage 4 — Sale gates

Question: does `livestockSaleGate` enforce withdrawal, movement certificate and standstill at the finishing outlet, and does `sellLivestockProduct` post one state-derived cash amount?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `sell_product`/`send_to_processing` are livestock-only tools (`registry.ts:732-742` LIVESTOCK_ONLY_TOOLS); `sellLivestockProduct` (`registry-livestock-sales.ts:410`) shared by markets/market-channels callers (`markets.ts:862`, `market-channels.ts:902`) | Pass |
| Reachable | Hard refusals before any cash/head mutation: caller price args → `INVALID_SALE` (:444-456); unmapped product → `INVALID_SALE` (:463-472) | Pass |
| Executed | `livestockProductGateBlock` (:347-407) runs `livestockSaleGate` per herd before settlement; live-animal outlets in `registry-livestock.ts:2510`, `registry-livestock-depth.ts:277,504`, `registry/animal-care.ts:1197` call the same gate | Pass |
| Effective | Gate order (`livestock-sale-gate.ts:405-697`): clinical-sick → arrival standstill (:456-470) → quarantine/material-vector/control-zone → withdrawal via `saleGateForHerd` (:588-606) → deadstock → `certificateForHerd` null ⇒ `CERTIFICATE_REQUIRED` (:627-637). Maturity (broiler-only) is last (:647-680), so feedlot is not blocked by a market-weight rule | Pass |
| Observable | Rejections return gate code + `enablingTool` (`livestockSaleEnablingTool`, gate :100-138) + daysRemaining/withdrawalTicksRemaining; non-destructive (state returned unchanged on block) | Pass |
| Settled/durable | One cash posting per sale from persisted herd/lot truth; caller price/grade keys are echoed in `ignoredCallerArgs` (:419-442) and rejected if price-like. `procedureAdjustedSaleCents` (`livestock-sale-gate.ts:145-154`) applies the one procedure multiplier at `registry-livestock.ts:2480,2645`. Partial exits use `removeHeadAndValue` capped at book value (`livestock-value.ts:138`) | Pass |
| Repeatable | Gate re-reads persisted treatments/movements each sale; retired animal IDs cannot be resold via scoped `animalIds` (lat livestock-systems#Movement) | Pass (runtime not probed) |

Caveat: the gate's weaned-head premium fields (`livestock-sale-gate.ts:421-433`) are computed for every herd including feedlot — see stage 5/F103-01. That does not weaken withdrawal/certificate/standstill enforcement.

**Stage verdict: Fully functional for finishing sale (source-verified). Runtime not re-probed.**
