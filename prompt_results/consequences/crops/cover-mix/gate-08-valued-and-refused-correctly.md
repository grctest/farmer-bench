# Gate 8 — Valued and refused correctly

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

- `cover_mix` has `base_price: null` (`cover_mix.json:50`), so
  `settledLotPriceCents`/`buildSettlementTicket` cannot pay cash for it.
- The only economics are the soil-service credit
  (`COVER_MIX_SERVICE_CREDIT_CENTS_AC × acres` posted to `other_income`,
  `crop-operations.ts:1470`), the N credit (`crop-operations.ts:1425`), the +2%
  follower quality (`crop-quality.ts:664`) and weed suppression
  (`crop-operations.ts:1457`).
- `soilServiceCreditCents` reads the ledger postings by memo and de-duplicates
  per memo (`scoring.ts:895`), so a replay cannot double-count.

No outlet can turn a cover-mix lot into cash. **Verdict: pass (source-verified).**
