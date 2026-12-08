# Verification

## Method
Source-first review of `state/foundation-seams.ts`, `state/herd-care-state.ts`, `state/herd-state.ts`,
`livestock-health.ts`, `livestock-sale-gate.ts`, `livestock-processing.ts`, `food-safety.ts`,
`waste-system.ts`, `livestock-tick-helpers.ts`, `observe-alerts.ts`, `ledger.ts`, `scoring.ts`.

## Source-derived checks
| # | Check | Result |
|---|---|---|
| 1 | Infection is persisted (pathogen, severity, stamps, radii) | Pass — `HerdDiseaseState`, `HealthEpisodeState` |
| 2 | Cohort/flock spread rolls up once | Partly verified — `settleMortality` integer debt; pen-level SEIR not probed |
| 3 | Movement/isolation cannot be bypassed | Pass at gate; **Gap** for non-avian unresolved distance (F2) |
| 4 | Treatment/withdrawal persisted until expiry | Pass — `withdrawalTicksRemaining` |
| 5 | One sale-gate code set across outlets | Pass — `LIVESTOCK_SALE_GATE_CODES` |
| 6 | Food-safety hold blocks sale + donation | Pass for `SharedConsumptionOutlet`; honey scope **Gap** (F3) |
| 7 | Apiary hold survives early bottling | Pass by design (`apiarySaleBlocked` re-checks at sale) |
| 8 | Processor slot cannot double-book | Pass — `processorSlotLedgerKey` + `processorBookedHead` |
| 9 | Condemned stock cannot regain premium | Partly verified — grade/hold carry; processor acceptance **Gap** (F1) |
| 10 | Year-boundary persistence | Partly verified — absolute stamps pass; relative disease countdown unproven (F4) |

## Replay / year-boundary assertions
- Episode `startedYearIndex` and `materialLotId` are absolute and replay-stable.
- Withdrawal is tick-based, so it survives day/year rollover identically.
- `residueTestResult` is a persisted outcome, so a retry does not re-roll.

## Explicit non-re-probed statements
- **Runtime not re-probed.** No seed-1/2/3, cohort/individual-detail, 730-day or `realism_v1` run; no dispatcher probe (none authorized).
- No tests, lint, typecheck, `lat check`, full checks or providers were run.
- Gate 10 is **Not verifiable**, not passed.

## Enhancement pass
- **Re-verified (source-verified)**: `HerdDiseaseState` `herd-care-state.ts:77-88`; countdown decrement/clear `livestock-disease.ts:212,256-258`; `diseasePenalties` `livestock-tick-helpers.ts:81-124`; `withdrawalTicksRemaining` `livestock-health.ts:174-182`; `recordTreatment` `:143-171`; `processorDeliveryAcceptance` `livestock-processing.ts:964-1024` with callers `markets.ts:1636`, `registry-livestock-depth.ts:654` preceded by gates at `markets.ts:1419` / `registry-livestock-depth.ts:517`; `processorSlotLedgerKey` `:180-219`; `cullSettlementCents` `:589`; `chargeWasteDuty` `waste-system.ts:172`; `postEvasionFine` `livestock-sale-gate.ts:327-383`.
- **Re-verified (committed-artifact)**: the four implementation-map documents are absent from `lat.md/`.
- **Invalidated**: F3 — only `honey_extracted` is a hive product id (`catalog/data/products/livestock.json:21`) and every traced outlet consults `apiarySaleBlocked`.
- **New**: NEW-01 — `postEvasionFine` caps the fine at cash and then marks the evasion settled (`livestock-sale-gate.ts:344-347,368-378`).
- **Could not be re-probed**: runtime pen-level spread and 730-day carry-over (no probe authorized).
- **Queries used**: grep `daysRemaining` under `src/farmbench/engine`; grep `beeswax|comb.honey|royal.jelly|propolis|bee.pollen|honey` in `catalog`; grep `honey_extracted` across `src/farmbench`; grep `processorDeliveryAcceptance`; grep `livestockSaleGate` under `tools`; grep `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS|postEvasionFine`; reads of `herd-care-state.ts:60-104`, `livestock-disease.ts:190-279`, `livestock-health.ts:140-189`, `livestock-processing.ts:940-1029`, `livestock-sale-gate.ts:225-384`, `community.ts:360-429`, `food-safety.ts:940-997`.
- **Evidence-class summary**: source-verified for all re-checked claims; committed-artifact for the docs check; no runtime-probed claims. The original verdict stands.
