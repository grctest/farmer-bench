# Gate 8 — Valued and refused correctly (potato)

Verdict: **partial**.

## Trace tuple

- Public action: sell a US No.1, US No.2, sample, bruised, blighted or frozen potato lot at processor, food hub, CSA or fallback.
- Handler: `market-sale-paths.ts#settledLotPriceCents` → `crop-quality.ts#cropQualityRefusal` →
  `grade-discounts.ts#GRADE_DISCOUNTS` → `elevator.ts#buildSettlementTicket`; outlet matrix
  `crop-quality.ts#potatoOutletGradeDecision` consumed at
  `markets-specialty.ts:1605-1612`.
- Persisted truth read: lot `grade`, `bruisePct`, `storageQuality.storageLossPct`,
  `chillingPct`, `moisturePct`.
- Grade effects verified: US No.2 pays 2% less, sample 15% less, chilled 25% less, rotted 40%
  less (`grade-discounts.ts`); bruise ≥ 25 caps `sample`, ≥ 10 caps US No.2 on a US No.1
  (`market-sale-paths.ts:514-517`).
- Contract gate: potato is a `CONTRACT_SALE_STRICT_CROPS` member, so no signed buyer → `no_contract`
  refusal at every outlet (`timing-curves.ts:1069-1072`, `market-sale-paths.ts:572-577,127`).
- No caller label upgrade: grade is derived from lot truth; caller price is bounded by the engine
  quote.
- Buyer/disposal: refused lots pay zero and route to shared disposal.
- Ledger/NAV: one posting per sale; no double pay.
- Exact symbols: `settledLotPriceCents`, `potatoOutletGradeDecision`.
- Evidence class: **source-verified**.

## Gaps

- The outlet decision (processor `sample → refuse`, food hub `sample → discount`, CSA
  `sample → discount`) is attached as `potatoGradeAdvisory` data but never changes price or
  refuses the sale (PT-4). A sample lot is therefore paid at the generic 15% grade discount at
  every outlet.
- Harvest reports `contractSettlementMode: 'spot_fallback'` with the 0.8 factor for an unsigned
  potato crop, while the sale path refuses it as `no_contract` (PT-3).
- No runtime pricing probe.
