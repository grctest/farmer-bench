# Verification — oats

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary), `realism_v1` for cool/wet seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `oats.json` → 1100 GDD at 4.4/29 C, plant Mar 20–Apr 25 (opt Apr 1–15), harvest Jul 5–25, 90 bu/ac, 400¢/bu, 2.5 bu/ac seed, 0.85 stand, N ref 60, flags `stubble_crop,storage_sensitive,straw_yielding`; handling 32 lb/bu, safe 12–13%, severe 16%.
2. Bushel basis [source-verified]: `BUSHEL_WEIGHT_POUNDS.oats = 32` (`src/farmbench/core/units.ts:34`); `SEED_BUSHEL_CROP.oats = 'oats'` (`src/farmbench/catalog/seed-populations.ts:89-98`); `seedRateSeedsPerAcre` converts through it (`seed-populations.ts:197-198`).
3. Ky [source-verified]: small-grain curve `{overall:1.0, boot_anthesis:1.3}` (`src/farmbench/engine/yield.ts:202`), mapping `yield.ts:240-247,267-269`.
4. Contract fallback [source-verified]: `oats` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1052`), factor 0.8 (1111).
5. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).
6. Storage/Night callers [source-verified]: `advanceWetHoldingClocks` (`src/farmbench/engine/market-system.ts:528`), `grainNightShrinkLoss` (665), `applyCoStoredRiskIndexesNight` (755).

## Replay and year-boundary assertions (to run when authorized)

- Day 365 diff: stand, seedbank, lot moisture/grade, ledger, NAV unchanged by rollover.
- Replant: seed debited 2.5 bu/ac both times on the 32 lb/bu basis.
- Nurse crop: termination mints no grain lot and banks the cover credit once.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
