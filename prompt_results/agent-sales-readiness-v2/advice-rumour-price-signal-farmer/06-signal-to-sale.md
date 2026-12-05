# 06 — Signal-to-sale (prompt §3.6)

Question: can the agent act on a signal and realize a different sale price?
**Evidence: source-verified. Yes on `sell_spot` (and HTA pricing) — with a
corn-anchor defect and no other outlets.**

- `sell_spot` rail: `signalRef` → `adviceSaleDecision`
  (`engine/market-advice.ts:458`, persisted + 3-day fresh) →
  `adviceSalePriceMultiplier:496` (price topics only; drift vs engine price
  capped at `ADVICE_SALE_PRICE_CAP_BPS` 100 bps `±1%`, `:508-530`) →
  applied to the settled base price (`markets-tool-sell-spot.ts:628-635`) →
  `sellSpotLot` ledger with memo `adviceSaleMemo:484`
  (`signal=… topic=… value=…±…`). Result echoes `advicePriceMultiplier`
  when ≠1 (`:828`). Non-price topics: multiplier 1, memo still appended.
- HTA rail: `price_hta` (`markets.ts:522-535`) → `priceHtaContract`
  (`engine/marketing-contracts.ts:742#adviceHtaDecision`) — fresh hta-topic
  signal locks a bounded `appliedValue`; absent ref leaves spot pricing
  byte-identical; stale/wrong-topic fails before state change (`:748-754`).
- **Corn-anchor defect (High).** Price truth is always corn:
  `adviceTopicTruth` default branch (`market-advice.ts:238,299`) and the
  tool's immediate truth (`info-advice.ts:492-493`) both use
  `marketPrice(corn)`. The signal stores `subjectId:'corn'`, but
  `sell_spot` never checks it against the lot crop: drift =
  (cornSignal − lotCropPrice)/lotCropPrice, capped ±1%. Selling soybeans
  (~1200¢ profile) on a corn (~500¢) signal ⇒ drift ≈ −58% ⇒ **always −1%**;
  selling a cheaper crop ⇒ always +1%. The cap converts a grounding bug
  into a systematic one-directional tax/bonus by crop.
- **Outlet parity.** Grep `signalRef` across `tools/registry/`: only
  `sell_spot`, `price_hta`, and `get_advice` readback. `sell_direct`,
  `settle_elevator`, forwards (signing), futures, limit orders, specialty,
  coop, processing, negotiation sales: no signal reference, no multiplier.
  `adviceBasisLockDecision` (`market-advice.ts:641`) is exported with
  **zero production callers** (grep: definition + tool-description mention
  only) — basis signals can be bought and delivered but never consumed,
  contradicting `info-advice.ts:272`'s description.

**Verdict.** A real, bounded signal→cash rail exists on exactly one spot
outlet; its grounding makes it crop-biased, and the wider outlet/basis
surface is dead. F-08-1 (High), F-08-3 (Medium).
