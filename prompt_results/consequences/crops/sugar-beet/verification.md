# Verification — sugar beet

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 rotation/year-boundary), `realism_v1` for zone/frost seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `sugar_beet.json` → 1550 GDD at 4.4/30 C, plant Mar 25–Apr 30 (opt Apr 1–20), harvest Sep 20–Nov 15, 35 t/ac, 4,800¢/t, 55,000 seeds/ac, 0.65 stand, N ref 150, flag `root_crop`; root handling 75–78% harvest moisture, holding 240–720 h.
2. Quality bands [source-verified]: `SUGAR_BEET_QUALITY_BANDS` sucrose 11–21 (base 16.5), tare 4–20 (base 6), value factor 0.75–1.2 (`src/farmbench/engine/crop-quality.ts:259,309-310`); `sugarBeetQuality` (323-354).
3. Value-factor cash path [source-verified]: `src/farmbench/engine/market-sale-paths.ts:687-698` (state-derived factor > 1 can raise payable, cap 1.2).
4. Clamp [source-verified]: `rootHoldingDays` (`src/farmbench/engine/crop-quality.ts:361`); `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (1/1.8/2.4/3); `rootFrostExposureLossPct` (0.5%/degree, cap 5%); `protectClampLot` (2557).
5. Plow obligation [source-verified]: `PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet` (`src/farmbench/engine/field-history.ts:786`); `plowObligationResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`).
6. Contract mode [source-verified]: `sugar_beet` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1050`) but not strict; 0.8 fallback (1111); comment `src/farmbench/engine/market-sale-paths.ts:663-664`.

## Replay and year-boundary assertions (to run when authorized)

- Clamp past 30 days unprotected → sugar loss and tare rise into the value factor.
- High-sugar lot → assert payable rises exactly once (book vs factor not double-counted).
- Day 365 diff: no reset of stand, clamp state, plow obligation, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
