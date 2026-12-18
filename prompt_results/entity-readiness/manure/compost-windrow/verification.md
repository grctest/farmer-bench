# Verification record: compost windrow

## Method

- Source-first static audit of the current codebase. No `bun test`, no full check chain, no live model provider/LLM API and no fixed-seed dispatcher probe (not authorized). **Runtime behavior was not re-probed.**
- Evidence frame (recorded, not executed): seed 1, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day, 1,460 ticks).
- Labels used throughout: **source-verified** for statements derived from current `src/` and `lat.md/`; **historical** for prior-audit caveats. No `runtime-probed` or `committed-artifact` claim is made. Source arithmetic can prove a gap or an impossibility; it cannot prove that a dispatcher path succeeds.

## Design documents read (non-test)

`lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/tool-catalog.md`, root `README.md`; targeted reads of `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`. The `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` map was used as the implementation map; `plans/` and `deferred/` were not used to establish status. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Source files inspected (current)

- `src/farmbench/engine/manure-storage.ts` — constants `:88-115`; `CompostWindrowRecord` `:126-148`; `MANURE_STORAGE_KINDS` `:89-93`; `registerManureFacility` `:343-391`; `manureReconciliation` `:447-466`; `dailyManureKg` `:528-536`; `advanceManureStorageNight` `:559-701` (fill/cure/overflow); `haulManure` `:747-859`; `buildCompostPile` `:862-933`; `turnCompost` `:936-982`; `applyFinishedCompost` `:985-1153`; `manureAlerts` `:1169-1269`; `mmpCadenceView` `:1290-1360`.
- `src/farmbench/engine/finance-system.ts` — Night call site `:186`; `src/farmbench/engine/finance/structure-wear-night.ts` — facility condition decay `:12`, `:33-52`.
- `src/farmbench/engine/manure-management.ts` — `MMP_ANIMAL_UNIT_THRESHOLD` `:17`; `mmpCadenceWindow` `:98-142`; `mmpCadenceStatus` `:152-180`; `manureManagementStatus` `:204-325`.
- `src/farmbench/engine/waste-system.ts` — duties `:74-119`; `wasteCollectionDue` `:135-145`; `chargeWasteDuty` `:190-215`; `deadStockDeadlineHours` `:379-389`; `noticeFineCents` `:432-442`; `manureStorageSafe` `:450-466`; `advanceWasteNightTick` `:487+`; `WASTE_DUTY_REGULATIONS` `:814-866`; `pollutionLiabilityCents` `:929-943`.
- `src/farmbench/engine/manure-application.ts` — `MANURE_PROFILE_BANDS`/`MANURE_PROFILES` `:37-97`; species map `:99-108`; winter rules `:117-280`; `manureProfileIdForSpecies` `:448-452`; `MANURE_SETBACK_M` `:560-564`; feet table `:573-579`; `manureSetbackCheck` `:646-703`.
- `src/farmbench/engine/soil-amendments.ts` — `AMENDMENT_PROFILES` `:28-65`; `applySoilAmendment` `:222-376`.
- `src/farmbench/tools/registry/manure-storage.ts` — `manage_manure` schema and handlers `:36-372`; `src/farmbench/tools/registry/manure.ts` — `apply_manure`/`sell_bulk_lot` `:837-936`; `src/farmbench/tools/registry/operations.ts` — `get_waste_status` `:70-159`; `src/farmbench/tools/registry/compliance.ts` — `get_mmp_status` `:777-795`; `src/farmbench/tools/registry/field-work.ts` — `scout_field` `:697-737`.
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` `:844-905`, name-uniqueness `:907-917`, `providerVisibleTools` `:968-970`, `availableToolsForState` `:1054-1088`, `exportToolSchemas` `:1157+`.
- `src/farmbench/runner/dispatcher.ts` — `invokeTool` `:944-966`, validation/normalization `:1346-1381`, `assertSourceDerivedArgs` `:158-184`.
- `src/farmbench/engine/observe.ts` — `manureReadinessObservation` `:3847-3952`, `buildObservation` `:4013+`; `src/farmbench/engine/observe-views.ts` — manure alerts joined at `:5062`; `src/farmbench/engine/observe-alerts.ts` — `NOTICE_TOOL_BY_CODE` `:4512-4519`.
- `src/farmbench/engine/compliance.ts` — `sweepMmpDeadlines` `:628-709`.
- `src/farmbench/engine/state/manure-invariants.ts` — filing invariant `:128-320`, mass/cap invariant `:322-375`; `src/farmbench/engine/state/invariants.ts` — hub calls `:200-201`; `src/farmbench/engine/state/invariants-extra.ts` — caps `:1398-1401`; `src/farmbench/engine/tick.ts` — `runTick` `:83-120`.
- `src/farmbench/engine/scoring.ts` `:789`, `:995` and `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents` `:46-58`.

## Cross-checks performed

- `MANURE_STORAGE_KINDS` vs windrow `windrows` collection vs tool `kind` enum — all source-verified (pit/lagoon/stockpile only).
- `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55`, `MAX_COMPOST_WINDROWS = 12`, `MAX_MANURE_FACILITIES = 12`, `MAX_MANURE_HAULS = 24` — all source-verified at `manure-storage.ts:102-113`.
- Search for any caller of `turnCompost` penalty / `COMPOST_TURN_OVERDUE` / cure deadline — none found (CW-03).
- Search for `sheep`/`guardian_dog` in `MANURE_PROFILE_BY_SPECIES` — absent; `UNSUPPORTED` path confirmed (CW-02).
- Search for windrow term in NAV helper — absent (CW-05); in scouting/MMP reads — absent (CW-04).
- Duplicate tool-name check: `TOOL_REGISTRY` construction throws on duplicates (`registry.ts:907-917`); `manage_manure` appears once.

## Limits

- No 365-day run proves mass balance across the year boundary, second-season repeatability, or entity economics.
- No dispatcher probe: availability predicates, schema admission, idempotency and rejection envelopes were read from source but not executed.
- Dated prior reports and committed artifacts remain `historical`; they were cross-checked against today's `src/` and only used as leads.
