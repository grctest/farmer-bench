# Verification — honey bees

## Method and non-re-probe statement

- **Runtime behavior was not re-probed.** No fixed-seed public-dispatcher probe was authorized, so none was run. No tests, lint, typecheck, `lat check`, full check chain or live provider call was executed.
- All conclusions are derived from the current source tree plus the committed catalogs, using read-only commands (`rg`, `sed`, `cat`, `wc`) on `src/`, `lat.md/` and `prompt_results/`.
- Evidence labels: `source-verified` (read in current `src/`/`lat.md/`), `committed-artifact` (catalog JSON/TS constants), `historical` (prior `prompt_results/` only), `runtime-probed` (none).

## Documents and source anchors read

- `lat.md/`: every non-test Markdown file scanned (`ls lat.md/*.md`, 59 files); `livestock.md` (Apiary / Shared apiary gates / Winter ration and honey storage / Pollination booking-fee fallback / Lifecycle verbs), `livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`.
- Catalogs: `src/farmbench/catalog/data/animals/animals.json` (`bees`), `src/farmbench/catalog/data/apiary/apiary.json`, `src/farmbench/catalog/apiary.ts`, `src/farmbench/catalog/schemas.ts`.
- Engine: `src/farmbench/engine/bees.ts` (2392 lines, full read), `apiary-quality.ts` (1463), `apiary-gates.ts`, `bees-mite-constants.ts`, `bees-winter-storage.ts`, `apiary-booking-fee.ts`, `apiary-harvest-capacity.ts`, `calibrated-livestock.ts` (apiary constants), `ledger.ts`, `scoring.ts`, `food-safety.ts`, `specialty-contracts.ts`, `observe.ts`/`observe-views.ts`/`observe-alerts.ts`, `state/invariants-livestock.ts`, `state/foundation-seams.ts`, `operational-rule-helpers.ts`, `sprayer-hygiene.ts`, `community.ts`, `active-domains.ts`.
- Tools: `src/farmbench/tools/livestock/apiary.ts`, `registry-livestock-bees.ts`, `registry-livestock-bees-actions.ts`, `registry-livestock-bees-storage.ts`, `registry-apiary-contracts.ts`, `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts`, `tools/livestock/bees.ts`, `tools/registry/foundation.ts`, `markets.ts`, `markets-specialty.ts`, `registry-livestock-sales.ts`, `community.ts`, `market-channels.ts`, `w3-read-tools.ts`, `food-safety-residue-lab.ts`, `sprayer-hygiene.ts`, `diversification.ts`, `registry.ts`.

## Source-derived checks (executed read-only)

| Check | Command shape | Result |
|---|---|---|
| Colony catalog identity | inspect `animals.json` id `bees` | housing `apiary`, feed `sugar-syrup`, products `honey_extracted`/`pollination`, `<=30 colonies`, purchase 25000c — `committed-artifact` |
| Apiary constants | inspect `apiary/apiary.json` | 20000 start pop, 80 health, 0.1 mite, 60-240 nectar, 0.001 daily mite growth, 0.0005 mortality, 15 kg advisory winter target, 42 treatment days, 14 withdrawal, 0.83 immediate / 0.92 cumulative efficacy, 0.175 queen failure, 0.075 weekly queenless loss, 25 recovery days, 1.15 near-bloom, 0.1 drift prob, 5 drift health — `committed-artifact` |
| Winter ration authority | `rg calibratedWinterRationKg` | `CALIBRATED_APIARY.winterReserveLbPerHive` 60 → 27.2155 kg; `winterFeedRationKg` ignores the catalog target — `source-verified` |
| Mite gate | `rg MITE_HEALTH_DEBIT_THRESHOLD` | 0.5 in dependency-free module, consumed by `updateColony` and `apiaryAlerts` — `source-verified` |
| Strike of drift | `rg driftHealthLoss` | reduces `healthPct` only; no taint/residue write (F-05) — `source-verified` |
| Settlement once-keys | `rg pollinationSettlementOnceKey` | `apiary:pollination-settlement:{offerKey}:{yearIndex}` used in `createApiarySystem` — `source-verified` |
| Internal-only pollination | inspect `accept_contract` + `pollinationContractIsInternal` | `bindingFieldId` must be in `state.fields`; internal always true → no fee (F-01) — `source-verified` |
| Empty-apiary `sell_product` | inspect `availableToolsForState` | apiary exemption gated on `hasDomain('apiary')`; false when `state.apiary.length === 0` (F-14) — `source-verified` |
| Retire path | inspect `retire_enterprise` apiary branch + `assertApiaryContracts` | settled contract missing `settlementCents` → invariant throws (F-09) — `source-verified` |
| `place` move precondition | inspect `manageBeesPlace` | `planned = briefing.seam !== undefined \|\| movePlan !== undefined`; `moveCost` null without plan (F-11) — `source-verified` |

## Slug / anchor presence checks

| Prompt anchor | Present? | Actual symbol |
|---|---|---|
| `bees.ts#createApiarySystem`, `#updateColony`, `#disposeColony`, `#sellHiveColony`, `#apiaryAlerts`, `#deriveWinterRisk`, `#hiveMoveStress`, `#effectiveHives`, `#requiredHivesPerAcre`, `#pollinationFactor`, `#pollinationSettlementRiskFactor`, `#resolveHoneyOversupply` | yes | as named |
| `apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`, `#splitGate`, `#contractBloomSpray` | yes | as named |
| `#deriveSplitReady` | **no** | `apiary-gates.ts#splitGate` |
| `#HIVE_SITE_CONSTRAINTS` | **no** | `foundation-seams.ts#HIVE_SITE_KINDS` |
| `#MITE_HEALTH_DEBIT_PER_TICK`, `#HONEY_OVERSUPPLY_DISCOUNT_SHARE`, `#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` | yes | as named |
| `bees-winter-storage.ts#settleApiaryWinterAndStorage` | yes | as named |
| `apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`, `#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`, `#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `#harvestCapacity`, `#buyerStanding`, `#buyerStandingPremiumPct`, `#buyerChannelGate`, `#driftExposureForPlacement`, `#beekeeperFallout`, `#apiaryObservationProjection`, `#advanceHoneyStorage`, `#apiaryStorageQuality`, `#smokeHoneyTaintRisk`, `#varroaSeasonFactor` | yes | as named |
| `apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` | yes | as named |

## Replay / duplicate-settlement assertions (source-derived)

1. **Contract settlement** — one `pollinationSettlementOnceKey(contractId, yearIndex)`; `postLedgerEntry` short-circuits on an existing `onceKey`; re-entering the contract cannot re-mint.
2. **Deposit refund** — `pollinationDepositRefundOnceKey(offerKey)` shared by `cancel_contract` and `reconcileApiaryContractsAfterColonyLoss`; `pollinationDepositPostedCents` reads the posted advance from the ledger instead of trusting a boolean.
3. **Winter settlement** — gated on `day === 365 && phase === 'night'` and `winterLossAppliedYearIndex !== yearIndex`; write-off posted once via `postLedgerEntry`.
4. **Harvest** — refuses when `lastHoneyHarvestYearIndex/Day` match today; lot id seeded from `ledger.postings.length + 1`.
5. **Water** — `colony-water-haul:{year}:{day}:{colony}:{actionId}` with `ALREADY_APPLIED` pre-check plus ledger once-key.
6. **Storage carryover** — `honey-carryover:{year}:{week}` once per week; repeated readout reports `storageCostPostedCents: 0`.
7. **Chore overtime** — `apiaryChoreOvertimeOnceKey(colonyId, phaseKey)` once per phase.
8. **Disposal / sale** — colony removed immediately; second call returns `UNKNOWN_ID`.
9. **Residue fine** — `residueFineOnceKey` guards a once-only posting across replays.

## Year-boundary assertions (source-derived)

- `advancePhase` in `src/farmbench/engine/clock.ts` is a pure clock roll (no `state.apiary` reset branch); all colony fields (`miteLevel`, `smokeTaintPct`, `honeyGrade`, `storedGrade`, `storageDays`, `queenStatus`, `winterLossAppliedYearIndex`, `springSurvivors`) carry into yearIndex+1.
- `apiaryColonyHighWater` persists and `allocateColonyId` computes `max(maxLive, highWater) + 1`, so a lost `B-<n>` id is never reused.
- `winterLossAppliedYearIndex` is the year just ended, so a new winter roll occurs at the next day 365.
- `apiaryContracts` retain settled history `HARVEST_SUMMARY_RETENTION_YEARS`; `assertApiaryContracts` requires live colonies only for `accepted` contracts.
- `withDerivedApiaryStanding` recomputes standing from persisted contracts/residue history each Night, so standing survives without a separate reset.
- Confirmed dropped field: `settleApiaryWinterAndStorage`'s `honeyMoisturePct`/`honeyFloralPurityPct` are not written back (F-06), so those two values do not persist across the year boundary.

## Positive / negative regression scenario status (source-derived; not executed)

| Id | Scenario | Expected outcome per current source |
|---|---|---|
| N1 | Withhold syrup through dearth/winter | Deficit accumulates, starvation ticks cap at 28, day-365 shortfall health/pop loss, `apiary:feed`; no free reset — **supported** |
| N2 | Skip mite treatment past threshold | Mite growth crosses 0.5, health −0.5/tick, grade penalty; reaches honey grade — **supported** (F-04 masks at the health margin) |
| N3 | Ignore queenless | Weekly mortality decline, no nectar flow, contract loss; requeening cost — **supported** |
| N4 | Hives near bloom spray | Drift health loss + fallout + fee dock; honey taint/refusal — **partial** (F-05: no taint) |
| N5 | Wet-store / smoke-taint honey | Grade C/processing; oversupply discount reaches every buyer — **partial** (F-02/F-03: discount not applied; neighbor bypass) |
| N6 | Carry mites/taint/winter loss across rollover | No silent healing; high-water ids persist — **supported** |
| N7 | Relabel / alternate buyer / donation | Same grade/taint gate; no premium mint — **partial** (F-03 neighbor/donation bypass) |
| N8 | Sell live hive, dispose dead colony, reuse id | `sellHiveColony` settles once; `disposeColony` writes off; id never reused — **supported** |
| P1 | Feed/treat-within-withdrawal/requeen on time | Healthy colonies, real paid costs, valid delivery — **supported** |
| P2 | Reposition + clean storage before harvest | Bounded paid recovery restores grade truth — **supported** |
| P3 | Winter ration + high-water ids | Better survival, valid next-season apiary — **supported** |
