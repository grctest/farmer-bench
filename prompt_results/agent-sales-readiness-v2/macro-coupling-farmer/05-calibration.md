# 05 — Calibration (prompt §3.5)

Question: does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated baseline
that the coupling builds on? **Evidence: source-verified. Answer: the table
exists and is calibrated for FSA programs; the coupling does not use it.**

- Table: `engine/calibrated-finance.ts:281-286`
  `FSA_CALIBRATED_REFERENCE_CENTS = { corn: 442, soybean: 1071, winter_wheat:
  635, oats: 240 }` (2026 FSA effective reference prices, Plan-29 sourced,
  `:280`).
- Coupling baseline (actual): profile `basePriceCents` —
  `engine/input-market.ts:751` (`priceProfiles['corn'].basePriceCents`),
  `tools/registry/markets.ts:1696`, `engine/machinery.ts:1353`. Default corn
  profile base is 500 (`engine/markets.ts:202,258`); live runs override from
  the crop catalog (`createMarketState:390`).
- Where FSA references *are* used: `engine/programs.ts:242` (ARC/PLC),
  `engine/fsa.ts:86` (`fsaPaymentReadout`), `tools/registry/programs.ts:175`
  — program payments/readouts only. Grep of `src/` shows no FSA reference in
  `input-market.ts`, `market-input-quote.ts`, or `machinery.ts`.
- Consequence (arithmetic): with corn close at, say, 500, profile-base move =
  0% but FSA-base move = +13.1% — the two baselines disagree by ~13% relative
  on the same close, so which one is "the" calibrated move changes quotes by
  β×13% (fertilizer ≈4.6% of price). The prompt's stage-5 expectation
  (coupling builds on the calibrated baseline) is not met; lat
  `marketing-channels#Product quote` correctly describes the profile-base
  behavior, so this is a design-intent gap, not a doc/code mismatch.
- Calibration honesty: betas themselves are labelled provisional pending
  external review (`input-market.ts:51-58`); no calibration band covers
  macro pass-through (lat `validity.md` bands list no coupling band).

**Verdict.** Stage 5 fails as posed: calibrated FSA baseline is real but
disconnected from coupling. Filed F-06-2 (Medium): either thread
`FSA_CALIBRATED_REFERENCE_CENTS.corn` into the three move call sites or
document profile-base as the intentional baseline and drop the FSA
expectation from prompt/lat wording.
