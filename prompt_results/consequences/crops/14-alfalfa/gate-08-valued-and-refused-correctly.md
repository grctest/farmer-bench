# Gate 8 — Valued and refused correctly (alfalfa)

Verdict: **supported**.

## Trace tuple

- Public action: sell a US No.1, US No.2, sample or wet-baled alfalfa lot at processor, feed mill or coop.
- Handler: `market-sale-paths.ts#settledLotPriceCents` → `crop-quality.ts#cropQualityRefusal` →
  `grade-discounts.ts#GRADE_DISCOUNTS` → `elevator.ts#buildSettlementTicket`; forage lot
  provenance in `forage.ts`.
- Persisted truth read: lot `grade`, `moisturePct`, `storageQuality.storageLossPct`,
  `combustionRiskPct`.
- Grade effects: US No.2 pays 2% less, sample 15% less (`grade-discounts.ts:29-45`); a wet bale
  above the catalog severe gate (22%) is blocked at sale (`forage.ts:305`) and carries a nightly
  combustion draw.
- Contract: alfalfa is in `CONTRACT_DISCOUNTED_CROPS`, so an unsigned lot takes the 0.8×
  spot fallback at harvest rather than a hard refusal (`timing-curves.ts:1062,1102-1108`).
- No caller label upgrade: grade comes from the lot; caller price is bounded by the engine quote.
- Buyer/disposal: refusal matrix before the ticket; refused lots pay zero and route to disposal.
- Ledger/NAV: one posting per sale.
- Exact symbols: `settledLotPriceCents`, `alfalfaForageQuality`.
- Evidence class: **source-verified**.

## Caveat

The sale grade for hay is the persisted `alfalfaForageQuality` grade; the double age factor
(AL-2) makes old-stand hay grade lower than the published single-factor model. No runtime pricing
probe.
