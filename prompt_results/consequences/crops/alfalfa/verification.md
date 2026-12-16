# Verification — alfalfa

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730+ for stand-age claims), `realism_v1` for zone/weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `alfalfa.json` → 1000 GDD/cut at 5/30 C, seed Aug 10–Sep 10, cuts months 5/6/8/9, 6 t/ac, 15,000¢/t, 17.5 lb/ac seed, 0.5 stand; hay handling safe 15–18%, severe 22%.
2. Stand quality [source-verified]: `alfalfaEstablishmentFactor` (`src/farmbench/engine/crop-quality.ts:574`), `alfalfaStandAgeFactor` (595, 12%/yr to 0.65), `alfalfaForageQuality`; `perennialStandValueCents` (`src/farmbench/engine/crop-valuation.ts:70`).
3. Follower credit [source-verified]: `rotationQualityCreditEligibleSuccessor` (`src/farmbench/engine/crop-quality.ts:636`).
4. Termination [source-verified]: `COVER_TERMINATION_CROP_IDS` covers `alfalfa` (`src/farmbench/tools/registry-work-orders.ts`).
5. Contract mode [source-verified]: `alfalfa` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1063`); factor 0.8 (1111).
6. Persistence [source-verified]: no rollover clear of `cropStand`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).

## Replay and year-boundary assertions (to run when authorized)

- Multi-season cutting pressure: assert stand age factor declines to the 0.65 floor and never below.
- Wet bale >22%: assert combustion/heating risk and refusal at every buyer.
- Day 365 diff: no reset of stand age, bale state, rotation legacy, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and multi-year runs were not executed.
