# Verification — agritourism-season-revenue farmer

## Fixed evidence setup

- Seed: 42 (shared brief; prompt example `--seed 1`). Current ruleset. Opening scenario "standard diversified farm". Horizon 365 days.
- **No dispatcher probe was run**; runtime behaviour marked **not re-probed**.

## Verified (source-verified)

- `hostAgritourism` season, insurance, capacity and record gates; revenue/standing/labour math (src/farmbench/engine/diversified-enterprises.ts:434-568).
- Offering catalogue and caps (src/farmbench/engine/diversified-enterprises.ts:33-74, 258-266).
- Tool wiring `offer_agritourism` and `get_enterprise_status` (src/farmbench/tools/registry/diversification.ts:149-187, 422-560).
- Insurance predicate (src/farmbench/engine/programs.ts:1102-1122).
- `ownerHourConflict` call sites vs. `hostAgritourism` (src/farmbench/engine/custom-job-market.ts:381; src/farmbench/tools/registry/finance.ts:2545).

## Not verified

- Exact cash/NAV/standing delta over a 365-day run (no probe).
- Whether any scheduler path independently reserves owner hours for agritourism (would need a full read of scheduler reserve logic).

## Queries used

- `hostAgritourism|nonCropCoverageForAgritourism|ownerHourConflict|diversificationToolEntries`
- `nonCropCoverageForAgritourism` in `programs.ts`

The environment's directory-wide grep returned incomplete results for some patterns; every "not called" claim was confirmed by reading the caller files directly.

## Evidence-class summary

- source-verified: all material claims.
- runtime-probed: none.
- source-derived arithmetic: revenue = pricePerHead × heads × standingFactor.
