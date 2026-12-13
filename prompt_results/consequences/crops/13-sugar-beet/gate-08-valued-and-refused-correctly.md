# Gate 8 — Valued and refused correctly (sugar beet)

Verdict: **partial**.

## Trace tuple

- Public action: deliver a low-sugar/high-tare, frozen or sample lot to the cooperative or another buyer.
- Handler: `crop-quality.ts#sugarBeetQuality` → `#sugarBeetGradeForMeasuredQuality` →
  `#sugarBeetValueFactorForMeasuredQuality` → `market-sale-paths.ts#settledLotPriceCents` →
  `elevator.ts#buildSettlementTicket`.
- Persisted truth read: lot grade, `storageQuality.sugarContentPct`, `tarePct`, `clampCondition`,
  `storageLossPct`.
- Grade effects: US No.1 ≥16% sugar and ≤10% tare; US No.2 ≥14% and ≤14%; otherwise `sample`
  (`crop-quality.ts:276-294`). `sample` pays a 15% grade discount everywhere.
- Value factor: 0.75–1.2 from sugar/tare (`:297-310`).
- Coop: `CONTRACT_DISCOUNTED_CROPS` includes sugar beet; unsigned lots settle at 0.8×
  `spot_fallback` (not refused) because sugar beet is not in `CONTRACT_SALE_STRICT_CROPS`
  (`timing-curves.ts:1041-1072`) — a documented intentional fallback.
- No caller label upgrade: grade is derived from lot truth; caller price is bounded by the quote.
- Buyer/disposal: refusal matrix runs before the ticket.
- Ledger/NAV: one sale posting.
- Exact symbols: `settledLotPriceCents`, `sugarBeetValueFactorForMeasuredQuality`.
- Evidence class: **source-verified**.

## Value-factor cap (specific verification target)

`sugarBeetValueFactorForMeasuredQuality` can exceed 1 (up to 1.2), and the lot book value is
`base × settledValueFactor`. But `settledLotPriceCents` pays
`min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` unless
`stateDerivedValueFactor === true` (`market-sale-paths.ts:674-701`). That escape is unreachable:
no lot persists `settledValueFactor` (only read sites at `markets-specialty.ts:1288`,
`markets-tool-sell-spot.ts:639`, `logistics.ts:1767`, `market-sale-paths.ts:224`-style readers;
`harvest.ts#harvestToInventory` never writes it). So a >1 factor is clipped to the market quote
and cannot lift cash, contradicting the inline comment at `:679-681`. See SB-3.
