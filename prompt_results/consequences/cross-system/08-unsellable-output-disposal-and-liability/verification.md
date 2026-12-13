# Verification

Run identity: seed 1 (repeats 2, 3), ruleset `realism_v1` (sole), opening `standard`, observability `full`, livestock detail requested `herd` (engine `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for year-boundary/standing claims).

## Method

Source-only reads of engine, tool and state modules; caller checks by content search over `src/farmbench`. No app, dispatcher probe, test suite, lint, typecheck, `lat check` or provider was run. Prior prompt_results were not used as current truth.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Shared unsound gate refuses hold/residue/unsound at cash, donation and neighbour outlets | read `food-safety.ts:553-588, 858-977`; callers in `markets-tool-sell-spot.ts`, `market-channels.ts`, `community.ts`, `insurance.ts` | pass |
| Condemned animal refused at processing, auction and live sale | read `livestock-sale-gate.ts:476-760`; callers at `markets.ts:1505`, `registry-livestock-sales.ts:421,1404`, `registry-livestock-depth.ts:284,528`, `registry-livestock.ts:2648`, `animal-care.ts:1263` | pass |
| Honey hold re-checked at sale | read `food-safety.ts#apiarySaleBlocked`; caller `market-channels.ts:961` | pass |
| Dead-stock deadline is state-derived at the disposal gate | read `predation.ts#deadStockDisposalGate`; `deadStockConditionSeverity` callers | pass there; **fail** in the waste Night check (F08-03) |
| Dead-stock paid disposal lowers predation/disease factors | read `predation.ts:422-440, 1058-1075`, `DISPOSAL_METHODS` | pass |
| Spill liability bounded and once | read `waste-system.ts:237-333, 519-585` | bounded; cadence is per year (F08-02) |
| Waste duty charges are once-keyed | read `ledger.ts:147-159` (onceKey skip) and `waste-system.ts#chargeWasteDuty` | pass |
| Waste inspection standing hit applied | grep `standingHit` | **fail** (notice text only, F08-01) |
| Pollution rider is purchasable and persisted | read `manure.ts:856-928`, `waste-system.ts#activatePollutionRider`, `#pollutionRiderFor` | pass |
| Notice fines accrue once per day | read `waste-system.ts:587-647` | pass |
| Donation receipt is replay-safe and NAV-neutral | read `community.ts:269-395`, `food-safety.ts` neutralization in scoring | pass |
| Food-bank cap is pinned by the invariant | read `invariants-community.ts#assertFoodBankIntake`; `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | pass |
| Prevented-planting pays once per policy/event/year | read `insurance-engine.ts:574-640`; use in `insurance.ts:209,847` | pass |
| Non-crop claim is capped by coinsurance and notice | read `non-crop-insurance.ts:67-140` | pass |
| Expired finished goods refused and disposable | read `value-added-processing.ts#advanceProcessingNight`, `#disposeExpiredFinishedGood`, `gradedLotSaleGate` | pass |
| Contaminated eggs refused at every outlet and curable once | read `food-safety.ts#eggLotContaminationShare`, `#disposeContaminatedEggs`; tool in `species-husbandry.ts` | pass |
| Unsafe forage refused as feed and disposed once per year | read `waste-system.ts:940-1035` | pass |
| Disposal paths fail safely (no harness fault) | read `predation.ts#chooseDisposalMethod` returns codes; `food-safety.ts` disposal returns `{ok:false, code}` | pass |
| Year boundary clears no unsound/waste/claim stamp | read writers/readers; search for year-indexed resets | pass; capacity keys only |
| Collection miss across year boundary | read `waste-system.ts:480-512`, `automation.ts:422-425` | **fail** (F08-04) |
| No cash mint on any disposal path | read each disposal posting | pass (losses/fines/expense debit only) |

## Replay and year-boundary assertions (source-derived)

- Repeated disposal calls find the lot gone or the once key present, so no second posting occurs.
- Donation replay is rejected by `DUPLICATE_DONATION` on the persisted transfer id.
- Prevented-planting settlement checks the persisted `pp_paid:` marker, so a re-filed or crafted duplicate pays nothing on a later tick.
- Across day 365, `applications` stamps, claim fields, lot holds and donation receipts are ordinary persisted state; `resetFoodBankIntake` restores only the daily window.

## Authorized probe evidence

None. No probe was authorized, so no call list or hash is recorded.

## Not re-probed

- Seeded inspection samples, exact spill accruals, standing trajectories, and any 365/730-day hash.
- Whether a given opening farm produces each unsound state within one year; reachability is argued from registered tools and Night passes.
- Runtime absence of harness faults on a second season.
