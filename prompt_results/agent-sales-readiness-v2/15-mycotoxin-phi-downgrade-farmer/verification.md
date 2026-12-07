# Verification - 15 mycotoxin-phi-downgrade

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe; no bash used)

## What was verified (source-verified)

- PHI detection and grade override: `crop-completion-harvest.ts:642-666`, `:1337`.
- `phiViolated` persisted only in `harvestReport`: `:1386`; read at `harvest.ts:1010`.
- Zoned harvest literal `false`: `crop-zones.ts:1087`.
- Mycotoxin risk formula and threshold: `drying.ts:918-962`, `:1063`.
- Risk reaches sale grade: `markets-tool-sell-spot.ts:571-603`; `drying.ts:970`.
- Grade haircut to cash: `market-sale-paths.ts:562`; `markets.ts:950-979`.
- Traceability gates livestock/finished goods: `registry-livestock-sales.ts:650-665`;
  `food-safety.ts:414`; `w3-read-tools.ts:465`.
- Traceability is advisory for grain by design: `food-safety.ts:373-380`.
- Residue test exposure, fine and rejection: `food-safety.ts:178-198`;
  `markets.ts:963`; `registry-livestock-sales.ts:689-739`.

## What could not be verified

- The seeded 365-day realized cost of a PHI breach vs a compliant harvest.
- Whether the inspection lottery ever samples grain PHI (no such path found in
  the grain sale handlers).

## Queries used (grep tool, not rg CLI)

- `phiViolated`
- `residueTestAcrossLots|withPersistedResidueResults|finishedGoodSaleBlock|residueTestOutcome`
- `maltingBarleyQuality|barleyProteinPctFromNitrogen|...` (shared scan)
- `settledLotPriceCents`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
