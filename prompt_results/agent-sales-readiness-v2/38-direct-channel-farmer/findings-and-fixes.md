# Findings and fixes — direct channel

Verdict **READY-WITH-GAPS**: the crop direct channel is fully wired; the animal-product branch skips
standing scaling and labour is a pure cash sink.

## F1 [Medium] Livestock-product direct premium ignores standing

- **Where:** `src/farmbench/tools/registry/market-channels.ts:1035-1060` (livestock branch of
  `sell_direct`).
- **Why:** it adds `baseRevenue × headlinePremiumPct/100` without `directPremiumPct`, unlike the crop
  branch (`:1192`), so a low-standing buyer still gets the full premium.
- **Fix:** price the adjustment through `directPremiumPct(headline, standing)`.
- **Evidence:** source-verified.

## F2 [Medium] Packing labour is a cash charge with no labour-market effect

- **Where:** `src/farmbench/engine/direct-channels.ts#directLabourCostCents`;
  `market-channels.ts:1065-1080`, `:1280-1295`.
- **Why:** labour is posted as an expense regardless of crew availability or hours, and no work order or worker record is created.
- **Fix:** book real crew hours (or require available labour) instead of a notional cash charge.
- **Evidence:** source-verified.

## F3 [Low] Capacity is consumed by settled sales regardless of delivery outcome

- **Where:** `market-channels.ts:1300-1320` (counter written after sale).
- **Why:** a late/unfulfilled delivery still consumes the day's capacity; capacity is not reserved at booking.
- **Fix:** consume at booking and release on miss, or document the rule.
- **Evidence:** source-verified.

## F4 [Low] Certification requirement is permissive by omission

- **Where:** `market-channels.ts:1180-1195` (`channel.requires_certification` optional).
- **Why:** a premium channel without the field has no gate, and the animal branch hides the certification outcome.
- **Fix:** require explicit certification fields on premium channels and echo the outcome in both branches.
- **Evidence:** source-verified.

## F5 [Low] No typed channel summary / default channel

- **Where:** `src/farmbench/tools/registry/market-channels.ts#get_market_channels`,
  `#sell_direct`.
- **Why:** the agent gets raw catalog records and must always pass channel and crop.
- **Fix:** add a summary row with effective premium and a default resolution.
- **Evidence:** source-verified.

## Verified working

- **source-verified** All five `direct-channels` helpers have live callers in the `sell_direct` handler.
- **source-verified** The crop premium is standing-scaled and the standing delta is persisted and read back into the next premium.
- **source-verified** Daily capacity is enforced per `channel:crop:unit` with an explicit `CAPACITY_EXCEEDED` refusal.
- **source-verified** Labour is posted as a balanced ledger cost with an insufficient-funds refusal.
- **source-verified** The catalog's 9 channels load and `sell_direct` resolves them by id.
- **source-verified** The sale consumes a real lot and updates cash, inventory and standing.
