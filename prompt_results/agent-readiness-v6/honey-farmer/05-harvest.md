# 5. Harvest

> **Remediation status (2026-12-31): fully functional.** Measured moisture/purity persist and clear on a full harvest (HNY-10), the storage ceiling is cumulative (HNY-16), and the description advertises the Evening requirement (HNY-17). The text below is the original 2026-12-28 audit snapshot.

**Stage verdict: predominantly functional** — Evening `harvest` mints the saleable `honey_extracted`
lb lot with capacity, contract, withdrawal, labour, grade and hold gates and balanced postings; the
advisory `extraction`/`extraction_plan` is read-only (does not book labour or reduce honey — the
prompt text that described it as booking labour is now outdated). Grade inputs use defaults because
tick moisture/purity are not persisted (HNY-10), the storage gate is per-harvest (HNY-16) and the
Evening requirement is not advertised (HNY-17).

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` `harvest` | order 82 `apiary`, phase `M/A/E`; description does not say Evening | `registry-apiary-harvest.ts#harvestApiaryHoney` (64) | mints `honey_extracted` lot (`quantityLb`), reduces colony honey by harvest fraction, writes `lastHoneyHarvestYearIndex/Day`, sets grade/hold/chain audit/standing | next tick; `honey` lot now sellable | `inventory` lot integer lb; `apiary[]`; `apiaryContracts`; invariants; chain audit bounded 64 rows | returns lot id, grade, capacity, labour, oversupply, standing | debit `inventory` / credit `livestock_sales` + debit `labor` / credit `cash` | `harvestApiaryHoney`, `harvestCapacityPreview`, `apiaryExtractionLabour`, `honeyGrade` | source-verified |
| Exposed | `manage_bees` `extraction`/`extraction_plan` | `quantityKg` not in exported schema (HNY-08) | `manageBeesExtraction` (actions:1457) | **read-only**; `advisoryOnly:true`, `mintsLot:false`, returns `enablingTool:'manage_bees action=harvest'` | — | — | quotes `quotedKg`, worker hours, capacity, unharvested kg | none | `manageBeesExtraction`, `harvestCapacityPreview` | source-verified |
| Exposed | `manage_bees` `grade`/`honey_grade` | same | `manageBeesGrade` (actions:1412) | read-only; `honeyGradeFromHiveState` | — | reads moisture/purity/residue/smoke/health | returns per-colony grade + `gradeSource:'state'`; caller grade keys in `ignoredArgs` | none | `manageBeesGrade` | source-verified |
| Exposed | `manage_bees` `storage`/`dry_storage` | same | `manageBeesStorage` (storage:34) | charges one weekly carryover (once-keyed) when unsold honey and booked store; echoes caller storage keys | Night storage climate in `settleApiaryWinterAndStorage` | `apiarySeams` storage caps; `storageDays`; ledger once-key | `storedGrade`, `priceMultiplier`, `storageLossPct`, `storageCostCents` | debit `storage` / credit `cash` once per week | `manageBeesStorage`, `honeyStorageEconomics` | source-verified |
| Exposed | `manage_bees` `forage`/`forage_report` | same | `manageBeesForage` (actions:1587) | read-only | — | reads seam fields + events | `forageIndex`, `geographyFactor`, gates | none | `manageBeesForage`, `forageIndex` | source-verified |
| Exposed | `manage_bees` `standing`/`buyer_standing` | same | `manageBeesStanding` (actions:1670) | read-only; caller counters in `ignoredArgs` | — | `derivedApiaryBuyerStanding` | band, score, premium, quote | none | `manageBeesStanding`, `derivedApiaryBuyerStanding` | source-verified |
| Executed | phase gate | — | `harvestApiaryHoney` line 70 | non-Evening → `VALIDATION_ERROR {requiredPhase:'evening'}` | — | — | specific rejection | — | `harvestApiaryHoney` | source-verified |
| Executed | once-per-day gate | — | `harvestApiaryHoney` line 78 | any entry with `lastHoneyHarvestDay === day` → `CAPACITY_EXCEEDED` + `nextAvailableDay` | — | `lastHoneyHarvest*` persisted | specific rejection | — | `harvestApiaryHoney` | source-verified |
| Executed | contract / withdrawal gate | — | `harvestCapacityPreview`, `harvestApiaryHoney` | rented colonies excluded; any harvestable colony with honey in withdrawal → `LABEL_VIOLATION` + `withdrawalDaysRemaining` | contract window from `activePollinationContractColonyIds` | `honeyWithdrawalUntilTick` | specific rejection | — | `activePollinationContractColonyIds`, `harvestCapacityPreview` | source-verified |
| Effective | grade | — | `gradeForEntry` / `storageQualityForEntry` (harvest:205-232) | grade = worst of hive grade and stored grade; value = base × grade multiplier; oversupply stamped | tick sets `storedGrade` | lot `grade`, `valueCents`, `honeyOversupplyDiscountCents` | lot grade returned | inventory value | `honeyGrade`, `honeyGradeFromHiveState`, `apiaryStorageQuality` | source-verified |
| Effective | labour | — | `apiaryExtractionLabour` (apiary-quality.ts:260) | worker hours = ceil(kg/200×8+0.5) at state worker/owner rate | — | no lot yet | returns hours/cost/crew | debit `labor` / credit `cash` | `apiaryExtractionLabour`, `extractionLabour` | source-verified |
| Effective | hold | — | `honeyLotHoldUntilTick` (food-safety.ts:537) | lot `lotHoldUntilTick` set from any harvestable colony withdrawal tick | Night ticks advance clock | `lotHoldUntilTick`; `lotFoodSafetyBlock` at sale | `holdCountdown` in observation; `apiary_hold` alert | sale blocked (`HONEY_WITHDRAWAL_ACTIVE`) | `honeyLotHoldUntilTick`, `lotHoldActive` | source-verified |
| Settled | postings | — | `postLedgerEntry` (ledger.ts:150) | balanced: inventory/livestock_sales + labor/cash | — | ledger postings | — | NAV +value-labour at harvest; revenue counted at sale | `postLedgerEntry` | source-verified |

## Trace detail

- **Capacity**: `harvestCapacityPreview` sums harvestable colony honey, excludes active contract
  colonies, and applies `harvestCapacity(honeyKg, bookedExtractionKg, bookedStorageKg)` — default
  200 kg extraction / 500 kg storage for unbooked colonies, plus seam bookings from `stand_upkeep`.
  Capacity-limited lots are successful partial harvests; zero capacity returns `CAPACITY_EXCEEDED`
  with `capacityBound:true` and `unharvestedKg`.
- **Integer pounds**: `quantityLb = Math.floor(harvestableKg × 2.2046...)`, and `baseValueCents =
  quantityLb × 500`; the code refuses with `INSUFFICIENT_INVENTORY` if `quantityLb <= 0` or the
  product is not a `lb` honey product.
- **Grade** (HNY-10): the harvest reads `entry.honeyMoisturePct ?? 17.5`,
  `entry.honeyFloralPurityPct ?? 92`, `crystallized` from `apiaryStorageQuality`, plus
  `chemicalResidueViolation` and `smokeTaintPct`. The tick's computed moisture/purity are not
  persisted, so the harvest grade does not follow measured ambient humidity.
- **Oversupply** (HNY-09): `resolveHoneyOversupply` computes `discountedLb` and
  `discountCents`, and `withHoneyOversupplyOnLot` stamps them on the lot; `storageCostCents` is
  passed 0. The `sell_product` path never reads the stamp (see stage 6).
- **Once per day**: any successful harvest marks every entry's `lastHoneyHarvestYearIndex/Day`,
  including rented colonies.
- **Ledger**: balanced — `inventory` debit / `livestock_sales` credit for `valueCents`, plus
  `labor` debit / `cash` credit for `labour.costCents`.
- **Chain audit**: `recordChainAudit` writes a `harvest-sell` chain completion row; each colony's
  `chainAudit` keeps a bounded 64 extraction rows.

## Status

- Exposed: **partial** (`quantityKg` for the extraction quote is not in the schema; HNY-08).
- Reachable: **yes**.
- Executed: **yes** (phase, once-per-day, capacity, withdrawal, labour and hold gates).
- Effective: **partial** (grade ignores measured moisture; oversupply lacks a consumer).
- Observable/recoverable: **yes** (named codes; `holdCountdown`; `enablingTool`).
- Settled/durable: **yes** (balanced ledger; lot + audit persist across ticks).
- Evidence class: `source-verified`; no runtime probe.

