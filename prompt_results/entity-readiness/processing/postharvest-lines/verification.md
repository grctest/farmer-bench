# Postharvest lines - verification

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe authorized; no `bun test`, live provider or lat CLI.

## Verified (source-verified)

- `POSTHARVEST_LINES` (five kinds), `MAX_POSTHARVEST_LINES = 8`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`.
- `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `disposeExpiredGradedLot`.
- Night callers in `labor-system.ts:500-501`.
- `gradedLotSaleGate` call-site inventory: only `market-channels.ts:787` and `community.ts:437`.
- `get_postharvest_status`, `postharvestAlerts`, postharvest invariants, `computeNav` structures.

## Could not verify

- End-to-end profitability or a terminal 365-day state (no probe).
- Whether a real seeded run ever reaches capacity limits.

## Queries/commands used

- `grep -rn "advancePostharvestNight" src/farmbench`
- `grep -rn "gradedLotSaleGate" src/farmbench`
- `grep -rn "isGradedLotId|gradedSpoiled|GRADED" src/farmbench/engine/elevator.ts src/farmbench/tools/registry/markets-tool-sell-spot.ts src/farmbench/engine/market-sale-paths.ts`
- Direct reads of `postharvest.ts`, `crop-animal-expansion.ts`, `market-channels.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `observe-alerts.ts`, `invariants-extra.ts`.

## Evidence-class summary

- source-verified: all stage matrices and findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none used to establish current status.
