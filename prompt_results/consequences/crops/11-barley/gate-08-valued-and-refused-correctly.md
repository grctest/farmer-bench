# Gate 8 — Valued and refused correctly (barley)

Verdict: **supported**.

## Trace tuple

- Public action: sell a malting, feed, wet or DON lot at spot, elevator or specialty outlet.
- Handler: `market-sale-paths.ts#settledLotPriceCents` → `crop-quality.ts#cropQualityRefusal` →
  `grade-discounts.ts#GRADE_DISCOUNTS` → `elevator.ts#buildSettlementTicket`;
  `specialty-contracts.ts#maltingBarleyContractClaim`.
- Engine mutation/persisted truth read: lot `grade`, `moisturePct`, `germinationPct`,
  `donRiskPct`, `proteinPct`, `heatDamageApplied`, `refusalReason`.
- Refusal rules verified:
  - DON risk ≥ 50 → `sample`, zero payable at every outlet (`crop-quality.ts:2317-2324`).
  - malting with moisture > 13.5, protein outside 9–12.5 or germination < 95 → capped to feed
    (`crop-quality.ts:1922-1931`).
  - `feed` grade pays 12% less and `sample` 15% less (`grade-discounts.ts:40-45`); the malting
    grade pays no discount and the malting premium (150¢/bu) only at the contract outlet
    (`markets-specialty.ts:1542`).
  - barley moisture dock 8¢/bu above 13.5, 18¢/bu above 15 (`crop-quality.ts:2178-2192`) applied
    after the grade haircut (`market-sale-paths.ts:658-673`).
- No caller label upgrades: settlement derives grade from lot truth; a caller `malting` flag is
  echoed as ignored (`markets-specialty.ts:1331-1337`).
- Buyer/disposal gate: refused lots pay zero and route to the shared zero-value disposal
  (`market-sale-paths.ts#refusedSaleDisposal`).
- Ledger/NAV: one sale posting; no double pay across outlets.
- Exact symbols: `settledLotPriceCents`, `cropQualityRefusal`, `buildSettlementTicket`.
- Evidence class: **source-verified**.

## Caveat

A malting lot held past 120 real days ages to feed (`grainGradeAfterStorageDays`), but a
heat-damaged malting lot under 120 days keeps its premium because germination decay is not
enforced (BG-3). Runtime pricing was not re-probed.
