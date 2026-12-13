# Stage 5 - Harvest (extraction, grade, storage)

Does the Evening harvest mint a real saleable lot with capacity, contract, withdrawal,
labour, grade, and storage gates - and are the adjacent extraction/grade/storage
actions distinguishable from it?

**Stage verdict: functional with a High valuation gap** (HNY-06).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `manage_bees action=harvest` routed to `harvestApiaryHoney` (`registry-livestock-bees.ts#manageBeesCore`) | source-verified | pass |
| Reachable - phase | non-Evening calls return `VALIDATION_ERROR` with `requiredPhase: 'evening'` (`registry-apiary-harvest.ts#harvestApiaryHoney`) | source-verified | pass |
| Reachable - daily line | second harvest in the same apiary day returns `CAPACITY_EXCEEDED` with `nextAvailableDay` | source-verified | pass |
| Reachable - contracts | colonies reserved by an accepted pollination contract are excluded via `activePollinationContractColonyIds` | source-verified | pass |
| Reachable - withdrawal | any harvestable colony with honey and an active withdrawal returns `LABEL_VIOLATION` with colony ids and `withdrawalDaysRemaining` | source-verified | pass |
| Reachable - capacity | `harvestCapacity` splits unbooked colonies over the farm defaults (200 kg extraction / 500 kg storage) and booked colonies over per-seam ceilings; partial harvest is allowed and reports `unharvestedKg`/`capacityNote` | source-verified | pass |
| Reachable - labour/cash | `apiaryExtractionLabour` uses available worker wage or the loaded owner rate (never a tool price); `INSUFFICIENT_FUNDS` names `borrow_operating_line` | source-verified | pass |
| Executed - lot | integer `quantityLb = floor(kg * 2.2046226218487757)`, unique lot id `HNY-<year>-<day>-<phase>-<postings+1>`, product `honey_extracted`, unit `lb`, grade and hold persisted on the lot | source-verified | pass |
| Executed - ledger | `inventory` debit / `livestock_sales` credit at lot value; `labor` debit / `cash` credit at extraction cost | source-verified | pass |
| Executed - grade | lot grade is the worst of state-derived hive grades and storage grades; multiplier is the min of grade and storage multipliers; caller `moisturePct`, `floralPurityPct`, `smokeTaintPct`, `tempC`, `humidityPct`, `days`, `crystallized`, `crewSize`, `hourlyWageCents` are returned as `ignoredArgs` | source-verified | pass |
| Effective | colony honey is reduced by the harvested fraction; `buyerStanding` and `chainAudit` rows are updated; `lotHoldUntilTick` is carried from withdrawal | source-verified | pass |
| Extraction vs harvest | `manageBeesExtraction` is read-only: `advisoryOnly: true`, `mintsLot: false`, `enablingTool: 'manage_bees action=harvest'`, caller `crewSize`/`hourlyWageCents` ignored (`registry-livestock-bees-actions.ts#manageBeesExtraction`) | source-verified | pass |
| Grade read | `manageBeesGrade` returns state-derived grades and rejects caller grade inputs as `rejectedCallerGradeArgs`/`ignoredArgs` | source-verified | pass |
| Storage | `manageBeesStorage` persists caller `moisturePct`, `floralPurityPct`, `tempC`, `humidityPct`, `days` and revalues every honey lot by the new grade multiplier ratio (`registry-livestock-bees-storage.ts#manageBeesStorage`) | source-verified | **fail - HNY-06** |
| Observable | harvest result reports lot id, quantity, value, grade, multiplier, hold, labour, capacity, standing; `get_apiary_quality` reports stored grade and loss | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=harvest` (Evening), `extraction`, `grade`,
  `storage`, `clean_storage`, `forage`.
- Registration: `src/farmbench/tools/livestock/apiary.ts:46`.
- Handler: `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`;
  `registry-livestock-bees-actions.ts#manageBeesExtraction`, `#manageBeesGrade`;
  `registry-livestock-bees-storage.ts#manageBeesStorage`.
- Engine mutation: apiary honey, lot grade/storage fields, inventory append,
  `buyerStanding`, `chainAudit`, ledger.
- Scheduler/Night: colony nectar accumulation and storage climate advance
  (`advanceHoneyStorage` from `bees-winter-storage.ts#settleApiaryWinterAndStorage`).
- Observation/alert: apiary taint and hold rows (`observe.ts:3782-3809`).
- Ledger/NAV: lot value in the `inventory` NAV bucket; labour posted to `labor`.

## HNY-06 (High) summary

`manageBeesStorage` trusts caller-supplied storage conditions and revalues every
`honey_extracted` lot upward. Because `scoreFarmRun` and the NAV breakdown consume
`lot.valueCents` (`src/farmbench/engine/scoring.ts` inventory bucket;
`src/farmbench/engine/state/invariants.ts:1454` only range-checks it), a caller can set
ideal moisture/temperature/humidity/days (and `weeksCarried: 0` to zero the carryover
charge) to raise NAV/score without any real storage improvement. See
`findings-and-fixes.md#HNY-06`.
