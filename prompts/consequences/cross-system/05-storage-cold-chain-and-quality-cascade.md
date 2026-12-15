# Consequence audit — storage, cold chain and quality cascade

Audit how a product fails from intake through temperature, moisture, contamination and pest exposure, then regrades, is refused, is distressed-sold and is disposed of. Cover milk, eggs, grain, forage, fruit, flowers and fish with the same persisted lot truth; no caller label may laundering a degraded lot.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text to establish current status.
2. Work source-first. Read drying, storage, postharvest, forage, dairy, apiary, flower, fish, food-safety and sale code before consulting `prompt_results/`; historical audits only suggest probes.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A storage profile, grade label or advisory readout without a nightly writer and a buyer gate is not an implemented cascade.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for long storage and `realism_v1` where zone moisture matters.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and cross-system coverage matrix

Each product path must carry one persisted grade/temperature/moisture truth from intake to its final outlet.

| Product surface | Intake and failure truth | Verified anchors | Regrade/refusal condition |
|---|---|---|---|
| Grain | Wet holding hours, moisture, temperature, humidity, mycotoxin risk | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.wetHoldingHours`, `#InventoryLotState.moisturePct`, `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#wetBinSpoilageBu`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#clearWetClockIfDry` | Wet or hot lots regrade and are discounted or refused by elevator/buyer |
| Milk | Tank temperature, missed removal, SCC, processor pickup | `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#tankDumpNotice`, `#milkGrade`, `#TANK_TEMP_SAFE_MAX_C`, `#milkSccDiscountFactor`, `src/farmbench/engine/state/herd-state.ts#HerdState.pickupMisses` | Warm/high-SCC milk is downgraded or dumped at collect and sale |
| Eggs | Collected lot condition, holding time, flock health provenance | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.sourceHerdId`, `src/farmbench/engine/state/herd-state.ts#HerdState.productUnitsByProductId`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | Stale or unsafe egg lots cannot be sold or donated at premium |
| Forage | Curing moisture, storage type, spoilage and combustion risk | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, `#FORAGE_STORAGE_CAPACITY_KG`, `src/farmbench/engine/forage.ts#advanceForageNight`, `#baleForage`, `#forageAlerts`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState.foragePriceFactor` | Wet bales spoil or burn; unsafe forage is refused as feed |
| Fruit/produce | Holding profile, shelf life, graded lot, shrink | `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop`, `#produceHoldingLoss`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `#processHarvestLot`, `#advancePostharvestNight`, `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | Old or damaged produce regrades, is discounted and eventually discarded |
| Flowers | Cooler capacity, cooling gate, spoilage factor, bunch unit | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor`, `#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `#NON_BUSHEL_LOT_CODE` | Uncooled bunches degrade; unit-aware gates stop bushel routing |
| Honey | Storage temperature/humidity, moisture, purity, smoke taint, withdrawal | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality`, `#honeyGrade`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `#honeyLotHoldUntilTick` | Held or tainted honey is refused at sale even after bottling |
| Fish | Pond status and health-derived grade | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `#fishGrade`, `#fishProvisionalPrice`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/lender.ts#fishLienSaleGuard` | Poor-health fish grade down; unsound or liened lots blocked at sale |
| Cross-outlet | Quarantine, hold, residue, grade and unit gates | `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `#failedLotPriceCents` | Every outlet consumes the same lot truth; no weaker-channel laundering |

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Lot state and grain physics: `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#wetBinSpoilageBu`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#dryGrainLot`, `#preSaleStorageRiskView`, `#storageValueCents`, `#aerateGrainLot`, `#binEntryAllowed`.
- Storage capacity and air: `src/farmbench/engine/storage-logistics.ts#storageAirForDay`, `#storageCapacityAvailable`, `#storageOverflowBu`, `src/farmbench/tools/registry/storage.ts#storageCapacityWorkOrderBlock`, `#storageToolEntries`.
- Perishable lines: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#produceHoldingLoss`, `#produceHoldingProfileForCrop`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `#processHarvestLot`, `#advancePostharvestNight`, `src/farmbench/engine/forage.ts#advanceForageNight`, `#baleForage`, `#forageAlerts`.
- Cold chain: `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#tankDumpNotice`, `#milkGrade`, `#TANK_TEMP_SAFE_MAX_C`, `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor`, `#flowerCoolingGate`.
- Gates and settlement: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `#failedLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `#gradeDiscountFromPriceCents`, `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Hardened gates (verify each caller): `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/lender.ts#fishLienSaleGuard`, `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`, `src/farmbench/engine/community.ts#resetFoodBankIntake`.
- Observation and NAV: `src/farmbench/engine/observe-alerts.ts#postharvestAlerts`, `#noticeEnablingTool`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/community.ts#resolveDonationLot`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.

## 4. Numbered causal-chain steps

1. **Baseline** — record lot ids, product, unit, quantity, grade, moisture, temperature, holds, source ids, storage structure and opening NAV.
2. **Trigger** — create a reachable intake or storage failure through a public tool or Night path: wet intake, cooler outage, overfull bin, unclean changeover, missed collection or pest exposure.
3. **Immediate effect** — stamp wet hours, temperature, contamination, hold or grade on the persisted lot.
4. **Delayed degradation** — advance nightly shrink, spoilage, temperature drift, shelf-life loss and regrading under published clamps.
5. **Spread** — trace to the bin/dryer, cooler, herd ration, processor, elevator ticket, neighbour donation and buyer standing through persisted ids.
6. **Persistence** — prove grade, hold, residue and shrink stamps survive tick, phase, lot split and crop-year rollover.
7. **Observation** — name the first storage, cold-chain or produce alert with severity, lot ids, deadline and enabling tool.
8. **Recovery** — identify paid drying, aeration, cooling, cleaning, regrading, repackaging or disposal; reconcile cost, bounded gain and retained history.
9. **Value and refusal** — trace the same grade/hold truth through spot, elevator, direct, specialty, processing, feed and donation; a buyer must refuse or discount the degraded lot.
10. **Settlement** — reconcile inventory removal, drying/energy bill, cash, receivables, liabilities and NAV exactly once under retries and replay.
11. **Bypass attempts** — try relabeling, lot split, alternate buyer, bushel routing of a bunch/weight lot, donation, feed diversion, insurance, salvage or collateral.
12. **Verdict** — classify **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for storage and cold chain |
|---|---|
| 1. Triggerable and reachable | A public intake, store, dry, cool, collect or Night path can create the storage failure. |
| 2. Immediate and stateful | The failure changes persisted moisture, temperature, grade, hold, contamination or quantity. |
| 3. Progressive and bounded | Nightly shrink/spoilage/quality loss compounds under clamps; no instant arbitrary reset. |
| 4. Propagating | Degradation reaches dryer, cooler, ration, buyer, elevator, donation and neighbour through real ids. |
| 5. Persistent | Grade, hold, residue, wet clock and shrink survive their documented boundaries. |
| 6. Observable and actionable | Storage/cold-chain alerts disclose severity, lot ids, deadline and enabling tool before refusal. |
| 7. Recoverable at real cost | Drying, aeration, cooling, cleanout and disposal are priced once and bounded; history remains. |
| 8. Valued and refused correctly | Every outlet consumes one grade/hold/unit truth; no premium relabel or weaker-channel laundering. |
| 9. Settled and durable | Lot removal, energy/fee, cash, receivable, liability and NAV post once and survive replay. |
| 10. Repeatable and economical | A second cycle or 730-day run terminates without harness faults; support cost is separate. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Storage-failure and quality-cascade matrix

| Failure | Immediate effect | Delayed degradation | Spread path | Year-boundary assertion |
|---|---|---|---|---|
| Wet grain intake | `wetHoldingHours` and moisture stamp | `wetBinSpoilageBu`, shrink, `mycotoxinRiskIndex`, regrade | Bin, dryer bill, elevator ticket, malting contract | Wet clock, DON risk and grade follow splits and day 365 |
| Warm milk / missed pickup | Tank temperature, `pickupMisses` | `tankDumpNotice`, SCC discount, downgrade | Processor, fluid vs manufacturing outlet, herd health | Grade, hold and pickup misses persist |
| Stale eggs/unsafe egg lot | Lot condition and source herd id | Holding loss, unsound grade block | Collect, food-bank, direct buyer | Source and hold persist after flock replacement |
| Wet forage bale | Curing moisture, storage class | `FORAGE_STORAGE` spoilage, combustion risk | Ration, herd health, feed sale | Price factor and spoilage history persist |
| Overheld fruit/flower | Shelf-life/regrade stamp | `produceHoldingLoss`, `flowerCoolerSpoilageFactor` | Graded lot, wash/pack, florist, donation | Regrade and shelf life survive rollover |
| Held honey or fish | Hold/grade stamp | `apiaryStorageQuality` drift, `fishGrade` down | Bottler, buyer channel, food-bank block | Hold and grade persist until lawfully cleared |

Worst case: intake wet/unsafe product, skip every drying/cooling/cleaning action, then route through every buyer, donation and feed outlet, roll into a new year; each outlet must consume the same degraded truth.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation per product; verify severity, lot ids, deadline and registered `enablingTool`.
- Compare paid recovery: `dryGrainLot`, `aerateGrainLot`, cooling/repair, `processHarvestLot`, cleanout and disposal; reconcile energy, labour, fees, bounded gain and retained history.
- Trace grade/hold/unit through `lotConsumptionBlock`, `apiarySaleBlocked`, `bushelOnlyLotBlock`, `contaminationDowngrade`, `failedLotPriceCents` and elevator settlement; a distressed sale must be discounted, never relabeled premium.
- Attempt to launder by caller-provided grade/moisture/temperature, lot split, alternate buyer, bushel routing of weight units, donation, feed diversion, insurance or collateral; verify `CALLER_ATTESTATION_ARG_KEYS`/`callerAttestationIgnoredArgs` echo and discard the caller label and every outlet still consumes the same gate.
- Attempt free drying, duplicate heat-damage haircut, duplicate disposal and duplicate elevator ticket; each must be idempotent or fail closed.
- Verify `gradeDiscountFromPriceCents` and `elevatorSettlementTicketId` derive from persisted state rather than caller prices.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Store wet grain undried and mislabel it dry | Wet clock, spoilage, mycotoxin and grade reach buyer; label ignored. |
| N2 | Let milk warm and skip pickup | Tank dump/downgrade and pickup misses persist; processor refuses premium. |
| N3 | Bale wet forage in an full stack | Spoilage/combustion risk and capacity block settle; unsafe forage refused as feed. |
| N4 | Overhold fruit or uncooled flowers | Shelf-life/cooler spoilage regrades the lot; distressed value only. |
| N5 | Bottle honey or sell fish inside a hold | `apiarySaleBlocked`/`fishGrade` and consumption block refuse at every outlet. |
| N6 | Split a contaminated lot and roll into a new year | Grade, hold and residue follow every split; no silent recovery. |
| N7 | Route a flower bunch lot to the elevator | `bushelOnlyLotBlock` returns `NON_BUSHEL_LOT`; no mispriced bushel sale. |
| N8 | Route a held lot to donation/neighbour sale and sell liened fish | `sharedOutletLotBlock` refuses each `SharedConsumptionOutlet` and `fishLienSaleGuard` blocks the liened lot; no outlet parity break. |
| P1 | Dry, cool, clean and grade at real cost | Quality preserved with a real paid charge and retained history. |
| P2 | Retry drying and settlement | Single energy bill, single heat-damage stamp, no duplicate cash. |
| P3 | Repeat at seeds 2 and 3 and 730 days | Deterministic cascade and terminal state without harness faults. |

Every finding must add its own positive and negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit the storage/cold-chain cascade as a mechanism; enterprises and buyers are coupling paths only.
- Do not invent storage profiles, grades, shelf lives, hold codes or buyer gates. Dynamic ids come from persisted state and every cited source symbol must exist.
- Distinguish a persisted grade/hold from a notice, advisory projection, catalog capability or uncalled helper.
- Do not assume a product has a cold chain just because it has a storage catalog row; report a missing writer or reader as a gap.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/05-storage-cold-chain-and-quality-cascade/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — Critical/High/Medium/Low findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Report any product whose degradation has no live reader at a buyer as an explicit gap.
