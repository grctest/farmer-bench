# Stage 5 — No regrading by caller

Intent: a forged `grade`/`premiumCents` argument must be rejected, with both derived from state (`lat.md/enterprise-economics#Chains and sale paths`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1, with state-derived and forged-argument variants. **Observed ledger delta:** none observable for either variant — injected `EIO` aborted before dispatch; no forged-input result is fabricated. Source-verified below.

**Source symbols inspected:** `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118`; schema fallback `tools/input-schema-fallbacks.ts:258`), ignored sets in `tools/registry/market-channels.ts:691-699`, `tools/registry/markets-tool-sell-spot.ts:95`, `tools/registry/markets-specialty.ts:1365-1379`, `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:97-104`).

- `sell_direct` adds `grade` and `gradeId` to its ignored-argument set (`market-channels.ts:691-696`) and echoes them in `ignoredArgs` (`:697-699`); the effective grade comes from `directSaleEffectiveGrade(candidate, finishedPrice)` (`:659`).
- `sell_spot` filters `IGNORED_SALE_PRICE_ARGS` (`markets-tool-sell-spot.ts:95`) and prices through `spotQuoteForLot` (`markets.ts:721-790`) using `effectiveGradeForLot(lot)`.
- Specialty settlement ignores caller `grade`, `variety`, `ipPremiumCentsPerBu` and `priceCentsPerUnit` (`markets-specialty.ts:1332-1379`).
- No caller argument can set `input.grade` of `settledLotPriceCents`: every production call site passes `lot.grade`/`effectiveGradeForLot`/`directEffectiveGrade`.

**Verdict:** `works` — regrading is not reachable through any live sale tool.

**Findings:** none functional; runtime proof blocked (F-04).
