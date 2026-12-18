# Stage 4 — Compliance and deadlines

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Partial** — MMP/overflow/collection/notice deadlines are dated, penalized and actionable; the published `manure_storage` waste duty is never charged (M-02).

## Public tool / action and exact schema

- `get_mmp_status` (`compliance.ts#complianceToolEntries`, order 41, phase `*`, read-only) — generated schema.
- `get_waste_status` (`operations.ts#operationsToolEntries`, order 40, phase `*`, read-only) — generated schema; rejects a caller `day`, derives due day from `lastCollectionDay`.
- `file_report` (`compliance.ts#complianceToolEntries`) — `report_type: mmp` records an initial filing or due annual update and collects the modeled fee (`compliance.ts:488`).
- `activate_pollution_rider` (`manure.ts#manureToolEntries`, order 19.1, `operations`, `M/A/E`) — generated schema `capCents|riderCapCents`.
- `collect_waste` (order 57, `M/A/E`), `contain_spill` (order 58, `M/A/E`).

## Registration and availability predicate

All provider-visible, no `available` predicate; status reads in `*`, mutations in `M/A/E`. `file_report` MMP is the enabling tool named by `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` notices (`observe-alerts.ts#NOTICE_TOOL_BY_CODE:4513-4515`).

## Handler → engine mutation → persisted state

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| MMP threshold/fees | `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD = 500` (`:17`), `MMP_INITIAL_FILING_FEE_CENTS = 25_000` (`19`), `MMP_ANNUAL_FEE_CENTS_PER_AU = 15` (`21`), min 1,500 / cap 50,000 (`23-25`). `#manureManagementStatus` `:204-325` combines catalog facility AU, `manureStorageAnimalUnits` (`:45-56`) and herd AU. | source-verified |
| Cadence/status | `#mmpCadenceStatus` `:152-180` (new per prompt notes), `#mmpCadenceWindow` `:98-142`, `#mmpPIndexUpdateDue`/`#mmpSoilTestDue` 4-year, `#mmpSoilSamplesRequired` 1/10 acres, `#mmpAnniversaryMonthDue`; `$250` construction permit at 1,000 AU (`MMP_CALIBRATED_FRAMEWORK:63-76`). | source-verified |
| Late deadline penalty | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` `:628-709` — once per due year via `MMP_PENALTY_PREFIX` application marker, fine `min(45,000, fee × 10%)`, ledger `fines`/`cash`, reputation −2, `MMP_ANNUAL_UPDATE_LATE` notice with due year and amount; caller from `finance/lending-night.ts:126`. | source-verified |
| Construction review | `compliance.ts#sweepMmpDeadlines` `:710-750+` — at ≥1,000 AU, `CONSTRUCTION_REVIEW_*` notice + one-time `CONSTRUCTION_REVIEW_PENALTY_CENTS`; prompt note "maps to file_report" confirmed by `observe-alerts.ts:4514-4515`. | source-verified |
| Freeboard regulation | `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS.manure_storage` `:850-853` (`nutrient_management_plan`, "required freeboard held before spring; no topping over"); `DUTY_COST_CENTS.manure_storage = 8000` (`:115`); live `manureStorageSafe` alert (`manure-storage.ts:1199-1213`) and overflow fine (`manure-storage.ts:590-617`). **`chargeWasteDuty(..., 'manure_storage', ...)` has no caller** — see M-02. | source-verified |
| Waste cadence | `#WASTE_COLLECTION_INTERVAL_DAYS = 7` (`:39`), `#wasteCollectionDue` `:135-145`, `#nextCollectionDay` `:148-160`; `operations.ts#get_waste_status` `:92-192` publishes `nightSweep.dueDay/dueYearIndex/enablingTool: collect_waste`. | source-verified |
| Missed collection | `#advanceWasteNightTick` `:487-540` — due ordinal from persisted `lastCollectionDay + 7`, once-per-event `waste_collection_missed` marker, `COLLECTION_MISSED` notice with `enablingTool: collect_waste`. | source-verified |
| Notice-to-comply fine | `#noticeFineCents` `:432-442`, `#advanceWasteNightTick` `:619-677` — once per crop-year day past deadline, 500¢/day, `NOTICE_FINE` notice with dated message, total and `enablingTool: file_report`; caller `finance/lending-night.ts:168`. | source-verified |
| Dead stock / spill inspection | `#deadStockDeadlineHours` `:379-389` (24–72 h severity scaled), `#wasteInspectionOutcome` `:1079-1117`, `advanceWasteNightTick` `:679-755` charges sampled missed duties via `#chargeWasteDuty` (`:190-215`) and emits `WASTE_INSPECTION` notice (`enablingTool: get_waste_status`). | source-verified |
| Pollution rider | `#pollutionRiderPremiumCents` `:916-921` (10% of cap), `activate_pollution_rider` tool (`manure.ts:859-920`) debits `insurance`/credits `cash` once and persists `extendedSystems.pollutionRider`; `#pollutionLiabilityCents` `:929-943` nets spill liability against the persisted cap (`observe.ts:3874-3881` publishes premium). | source-verified |

## Observation / alert

- `mmpCadenceView` (`manure-storage.ts#mmpCadenceView:1290-1360`) reports unpaid/overdue/penalized-unpaid years and `overduePenaltyCents`; surfaced through `manureAlerts` `:1225-1244` (`manure:mmp_overdue`, enabling `file_report`) and `observe.ts#manureReadinessObservation` `:3857-3873`.
- `noticeEnablingTool` map (`observe-alerts.ts#NOTICE_TOOL_BY_CODE:4512-4520`) resolves `MANURE_OVERFLOW → manage_manure`, `MMP_ANNUAL_UPDATE_LATE → file_report`, `COLLECTION_MISSED → collect_waste`, `NOTICE_FINE → get_waste_status` (fallback only; the emitted notice itself carries `file_report`).

## Ledger / NAV settlement

- MMP late and construction-review fines: `fines` debit / `cash` credit (`compliance.ts:664-688, :723-737`).
- MMP filing fee exposure stays in NAV obligations via `scoring-nav-helpers.ts#complianceLiabilityNavValueCents` (`:64+`) until `recordsRetainedThroughYearIndex` passes (`lat.md/scoring.md:29`).
- Waste duty charges post `utilities` debit / `cash` credit (`waste-system.ts:196-213`); notice fine posts `fines`/`cash` (`:632-649`).

## Caveat (M-02, Medium)

`manure_storage` is published as a waste duty (8,000¢) with a freeboard regulation and is included in `WASTE_DUTY_KINDS` sampling, but `advanceWasteNightTick` only ever adds `spill_cleanup` and `dead_stock` to `missedDuties` (`:683-708`); no handler calls `chargeWasteDuty` with `manure_storage`. The *physical* freeboard consequence is still live through `manureAlerts` and the 8,000¢ overflow fine, so cash is not minted — but the advertised inspection duty is dead. See [findings-and-fixes.md](findings-and-fixes.md).

## "Resolved since prior audit" (historical)

- Prompt note "MMP filing invariant relaxed" confirmed: `state/manure-invariants.ts:308-319` accepts one initial filing and a consistent `lastAnnualFeePaidYearIndex`.
- Prompt note "construction-review notice maps to file_report" confirmed: `observe-alerts.ts:4514-4515`.
- Prior audit stage 4 (historical `stages.md:10`) was Pass on MMP constants; M-02 is newly identified from tracing duty charge callers.
