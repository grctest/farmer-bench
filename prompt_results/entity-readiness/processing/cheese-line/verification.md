# Verification - cheese line

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in the repository
- Opening scenario: `standard` (canonical opening, `CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`). The brief's "standard diversified farm" is not a defined scenario id; the canonical `standard` opening is the closest fixed scenario and was used as the reference.
- Horizon: 365 days
- Runtime: **not re-probed**. No dispatcher probe was authorised; `bun`/`node`/network were not used.

## What was verified (source-verified)

- `PROCESSING_LINES.cheese`: capital, capacity, yield, shelf life, register price, input (`value-added-processing.ts:56-68`).
- `MAX_PROCESSING_LINES = 6` (`:288`).
- `buildProcessingLine` guards and capital posting (`:542-616`).
- `processValueAddedBatch` input gate, capacity, yield, cost, provenance, mint and ledger (`:619-915`).
- `advanceProcessingNight` expiry, 60% haircut and cash-neutral write-down (`:925-1000`).
- `finishedGoodPriceCentsPerKg` (`:206-214`) and `finishedGoodSaleGate` (`:434-469`).
- Sale outlets and gates: `market-channels.ts:809-827`, `markets.ts:145-251`, `markets-specialty.ts:966-984`, `market-system.ts:1475-1487`, `community.ts:437-451`.
- Direct-channel settlement book-value cap: `market-sale-paths.ts:633-700`.
- `sellSpotLot` register settlement and anti-mint cap: `markets.ts:851-1048` (`:942-950`).
- Night pass caller: `labor-system.ts:500`.
- NAV: `scoring.ts:565-590`, `:618-640`.
- Observation/alerts: `observe.ts:3501-3504`, `observe-alerts.ts:1961-2026`.
- Invariants: `invariants-extra.ts:846-880`.

## What could not be verified

- Actual dispatcher routing and runtime outcomes (no probe authorised).
- Realised per-day profit and payback (requires a 365-day run; arithmetic only here).
- The actual raw milk lot value at a given seed (set by the milking path; an illustrative catalog-based value was used and labelled).

## Commands / queries used

- `find src/farmbench -type f`, `ls`, `wc -l` for the source map.
- `grep`/`grep -rn` patterns (ripgrep was not installed): `advanceProcessingNight|buildProcessingLine|processValueAddedBatch|get_value_added_status|finishedGoodSaleGate|finishedGoodPriceCentsPerKg|gradedLotSaleGate`, `computeNav|structures|valueAdded`, `POSTHARVEST_LINES|POSTHARVEST_PROCESSING_WINDOW_DAYS`, `fallbackArgKeysFor|validationInputSchema|inputSchemaGenerated`, `milk`, `STARTING_CASH_CENTS`.
- Direct file reads of the modules cited above and `lat.md/crop-operations.md`.

## Evidence-class summary

- source-verified: all findings and stage claims with file:line.
- committed-artifact: the prompt's "Current implementation notes" (VF4 caveat, CF/PH resolution notes); used only as dated context.
- runtime-probed: none.
- historical: prior audit knowledge not consulted for current status.

## Notes on the AGENTS.md checklist

No files under `lat.md/` or source were modified by this audit, so no lat.md update was required. The `lat` CLI was not run (not installed; the brief forbids it).
