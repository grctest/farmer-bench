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

## Enhancement pass

Re-verified without a runtime probe. Re-checked in current source: (a) `POSTHARVEST_LINES` five kinds, the 8-line cap and both window constants (`postharvest.ts:45-101,160-185`); (b) `pruneProcessedDays` as the only window consumer (`:294-321`) and the 3-key invariant (`invariants-extra.ts:138-146`); (c) graded-lot stamping and Night spoilage (`postharvest.ts:577-595,676-742`); (d) `gradedLotSaleGate` call sites (`market-channels.ts:787`; `community.ts:437`) versus `sell_spot` (`markets-tool-sell-spot.ts:607-650`) and the elevator; (e) the premium ledger (`postharvest.ts:557-560,610-631`); (f) the status payload (`crop-animal-expansion.ts:142-196`).

Re-checked and changed: PH-D is invalidated by the status payload's new `gradedLots` block; PH-B is downgraded because the constants are already distinct and documented.

Could not re-verify: runtime profitability, capacity saturation, dispatcher outcomes (no probe authorized). Fixed setup remains seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

Grep/read queries used this pass: `gradedLotSaleGate`, `gradedLotPriceCentsPerKg`, `POSTHARVEST_PROCESSING_WINDOW_DAYS`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `POSTHARVEST_MAX_RETAINED_DAY_KEYS`, `POSTHARVEST_LABOUR_CENTS_PER_MINUTE`, `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, `packaged`; direct reads of `postharvest.ts`, `value-added-processing.ts`, `market-channels.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `crop-animal-expansion.ts`, `observe-alerts.ts`, `invariants-extra.ts`.

Evidence-class summary for this pass: source-verified for every disposition; committed-artifact, runtime-probed and historical: none.
