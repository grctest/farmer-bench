# Gate 5 — Persistent

## Verdict

**Functional.** Mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing survive the tick, phase and crop-year boundaries; no silent reset was found. One valuation-only defect (F-09) and one dropped ambient quality field (F-06).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` (`inspect`, `grade`, `harvest`, `standing`); `get_apiary_quality`; `inspect_contracts`; Night rollover (`advancePhase`/clock). |
| Registration / availability | `manage_bees` and `get_apiary_quality` unconditional. |
| Handler | `createApiarySystem` (persists updated entries), `manageBeesCore` reads, `sellLivestockProduct`. |
| Engine mutation | Every tick spreads `...entry` so unmodified fields survive; `withDerivedApiaryStanding` re-derives standing from persisted contracts/audit; `apiaryColonyHighWater` persisted on establish/split; `winterLossAppliedYearIndex`/`springSurvivors` stamped on survivors. |
| Scheduler / Night caller | Tick runs every phase; `validateState` invariants (`assertApiaryContracts`, `assertApiaryDepth`) re-check persistence each turn; year rollover is a pure clock `advancePhase` (no apiary reset). |
| Persisted state | `miteLevel`, `smokeTaintPct`, `honeyGrade`, `storedGrade`, `storageDays`, `queenStatus`, `winterLossAppliedYearIndex`, `extendedSystems.apiaryColonyHighWater`, `apiaryContracts[]` (retained `HARVEST_SUMMARY_RETENTION_YEARS`), `chainAudit[]` (sliced to 64), `buyerStanding`, `state.notices`. |
| Observation / alert | `get_apiary_quality` publishes the persisted `honeyGrade`/`smokeTaintPct`/`winterRisk`; `apiaryStorageAlerts` `apiary_taint` row from persisted `smokeTaintPct`. |
| Recovery action | Recovery is bounded and persists: `clean_storage` removes 25 points once, `treat` writes a 42-day window, `requeen` writes 25-day recovery; none erase history. |
| Buyer / disposal gate | Persisted grade/standing drive the sale gate on subsequent years; `disposeColony`/`sellHiveColony` keep the high-water mark. |
| Ledger / NAV settlement | Ledger postings are append-only (`onceKey` short-circuit, monotonic posting sequence); `apiaryColonyHighWater` blocks `B-<n>` reuse. |
| Exact source symbols | `bees.ts#createApiarySystem`, `#disposeColony`, `#sellHiveColony`; `apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`; `invariants-livestock.ts#assertApiaryContracts`; `specialty-contracts.ts#derivedApiaryBuyerStanding`; `bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`. |
| Evidence class | `source-verified`. No runtime probe. |

## Boundary checks

- **Tick/phase:** all `ApiaryState` fields are spread forward; only `smokeTaintMitigationPct` is explicitly cleared after applying once.
- **Year rollover (`day 1`/`yearIndex+1`):** no code branch resets `state.apiary`; `winterLossAppliedYearIndex` (set to the just-ended yearIndex) allows a new winter at the next day 365; `seasonSeed`/`weatherForRunDay` re-derive weather only.
- **Failed persistence paths:** `settleApiaryWinterAndStorage` computes `honeyMoisturePct`/`honeyFloralPurityPct` but the tick omits them from the returned entry (F-06); `valueCents` of an apiary retired by `retire_enterprise` is dropped without write-off (F-09).
- **No silent healing found:** mite load, smoke taint, grade and queen status are not reset at year boundary; a lost `B-<n>` is retired via `apiaryColonyHighWater` so `allocateColonyId` never reuses it.
