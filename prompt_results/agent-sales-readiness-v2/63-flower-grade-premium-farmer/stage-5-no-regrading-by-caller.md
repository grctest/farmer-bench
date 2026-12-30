# Stage 5 — No regrading by caller

**Status: works for integrity; deviation from the prompt's "rejected with a named reason" criterion.**

- Probe: `bun .../probes/probe-flower-grade-edges.ts 1` (and seed 2).
- Observed:
  - `sell_direct` with `grade: 'florist_a', premiumCents: 50000` on a stored
    `florist_c` lot → `code: OK`, `grade: 'florist_c'`, `priceCentsPerUnit: 553`,
    `ignoredArgs: ['grade','premiumCents']`, **cash +24650** (legitimate sale at the
    stored grade).
  - `sell_direct` with `priceCentsPerUnit: 99999, gradeId` → `VALIDATION_ERROR`,
    `ignoredArgs: ['grade','gradeId','priceCentsPerUnit']`, **cash Δ 0**, standing
    unchanged.
- Symbols inspected: `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`,
  `src/farmbench/tools/registry/market-channels.ts` (`ignoredInputArgs`,
  `directSaleEffectiveGrade`, `settledLotPriceCents` call),
  `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`,
  `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`,
  `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`).

## What works

- The grade used for pricing is always `directSaleEffectiveGrade`, which reads the lot
  (stamped + `storageQuality.flowerQuality`, cooler-failure cull). The forged
  `grade` cannot change it.
- `sell_direct` and `settle_florist_demand` echo `grade`/price aliases in `ignoredArgs`.
- A price alias that the closed schema does not accept is rejected with
  `VALIDATION_ERROR` and leaves balances untouched.

## Gap

A forged `grade`/`premiumCents` is **ignored and echoed, not rejected with a named
reason**. The prompt's probe criterion expects a rejection that leaves balances unchanged.
Today the call succeeds and sells at the stored grade. See finding M3; the fix is to
reject `CALLER_ATTESTATION_ARG_KEYS` for settle-flower tools if a hard reject is required.
