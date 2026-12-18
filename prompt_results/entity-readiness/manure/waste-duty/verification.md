# Verification record: waste duty

## Method and constraints honored

- Source-first static audit of the **current** `src/` tree. Prior report files in this folder were read only as historical leads; no current status was inherited from them.
- No `bun test`, no full check chain, no CI command, no live model provider/LLM API, no fixed-seed dispatcher probe (not authorized). Runtime behavior was **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified. Only report markdown under `prompt_results/entity-readiness/manure/waste-duty/` was written.
- Evidence frame recorded, not executed: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon.
- Labels used: **source-verified** for current code facts; **historical** for prior-audit claims; **committed-artifact** for the dated lens JSON; no **runtime-probed** evidence exists in this run.

## Design docs consulted (non-test `lat.md/*.md`, plus root README/CHANGELOG)

`lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`, root `README.md`, root `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded from status determination, per the prompt.

## Source files inspected (exact symbols)

- `src/farmbench/engine/waste-system.ts` — constants `:39-72`, `WASTE_DUTY_KINDS :89-101`, `wasteCollectionDue :135`, `wasteDutyCostCents :176`, `chargeWasteDuty :190`, `WASTE_NIGHT_LIABILITY_CAP_CENTS :261`, `wasteNightLiabilityAccrualCents :319`, `deadStockDeadlineHours :379`, `noticeFineCents :432`, `manureStorageSafe :450`, `advanceWasteNightTick :487-798`, `WASTE_DUTY_REGULATIONS :814-866`, rider helpers `:910-974`, `wasteInspectionOutcome :1079-1117`.
- `src/farmbench/engine/manure-storage.ts` — `MANURE_STORAGE_KINDS :89-93`, compost constants `:102-104`, caps `:111-113`, `registerManureFacility :343`, `manureReconciliation :447`, `drawManureFromStorage :472`, `dailyManureKg :528`, `advanceManureStorageNight :559-701`, `haulManure :747`, `buildCompostPile :862`, `turnCompost :936`, `applyFinishedCompost :985-1153`, `manureAlerts :1169`, `mmpCadenceView :1290`.
- `src/farmbench/engine/manure-application.ts` — `MANURE_PROFILE_BANDS :37-66`, `manureVarianceActive :182`, `manureWinterSpreadAssessment :204`, `calculateManureNutrients :456`, `MANURE_SETBACK_M :560`, `manureSetbackMetres :603`, `manureSetbackCheck :646`.
- `src/farmbench/engine/manure-management.ts` — `MMP_ANIMAL_UNIT_THRESHOLD :17`, `manureStorageAnimalUnits :45`, `manureManagementStatus :204`.
- `src/farmbench/engine/soil-amendments.ts#applySoilAmendment :222`.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem :130-194` (manure Night call `:186`, covenants `:192`).
- `src/farmbench/engine/finance/lending-night.ts#covenantsNight :149-194` (waste Night call `:168`).
- `src/farmbench/engine/automation.ts#advanceWasteInspectionNight :452-542`, `#runNightAutomations :547-558`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem :2282-2314`.
- `src/farmbench/engine/tick.ts#runTick :83-120`; `src/farmbench/engine/ledger.ts#postLedgerEntry :150`, `#payOrAccrue :373-414`.
- `src/farmbench/engine/observe.ts#buildObservation :4013` (`manureReadiness` `:3646-3674`, rider `:3874-3881`); `src/farmbench/engine/observe-views.ts:1590-1619,5050-5080`; `src/farmbench/engine/observe-alerts.ts:4516-4519,4624`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants :127`; `state/manure-invariants.ts :27-125,128-320,322-375`; `state/invariants-waste.ts#assertWasteState :7-55`; `state/invariants-extra.ts#assertManureStorageState :1376-1424`, rider check `:2767-2776`.
- `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents :46`, `#complianceLiabilityNavValueCents :64`; `src/farmbench/engine/scoring.ts:789,835`.
- Tools: `src/farmbench/tools/registry.ts#providerVisibleTools :968`, `#availableToolsForState :1054`, `#exportToolSchemas :1157`, `#fallbackInputSchema :435`, `#validationSchemaFor :260`, `#mutationToolArgKeys :392`; `tools/registry/manure.ts#applyManure :216-832`, `#manureToolEntries :837-935`; `tools/registry/manure-storage.ts#manureStorageToolEntries :120-372`; `tools/registry/operations.ts#operationsToolEntries :70-416`; `tools/registry/compliance.ts#get_mmp_status :777`; `tools/input-schema-fallbacks.ts:1168-1189` and `input-schema-fallbacks.json`; `tools/tool-codes.ts` code registry.

## Caller verification (search results)

| Helper | Live callers found | Verdict |
|---|---|---|
| `advanceWasteNightTick` | `finance/lending-night.ts:168` → `finance-system.ts:192` | live |
| `wasteInspectionOutcome` | `automation.ts:495` → `runNightAutomations:558` → `scheduler/index.ts:2309`; `waste-system.ts:710` | live (dual) |
| `advanceManureStorageNight` | `finance-system.ts:186` | live |
| `manureStorageSafe` | `manure-storage.ts:1200`, `tools/registry/manure.ts:619` | live |
| `manureReconciliation` | `manure-storage.ts:568,714,1215`, `tools/registry/manure-storage.ts:221` | live |
| `pollutionRiderPremiumCents` / `activatePollutionRider` / `pollutionRiderFor` | `tools/registry/manure.ts:871,875,878,915,919`; `observe.ts:3875-3879`; `waste-system.ts:555,709` | live |
| `noticeToComplyDeadline` / `noticeFineCents` | `waste-system.ts:440,668` (in-message); public barrel re-exports only otherwise | live helper, limited read exposure |
| `WASTE_DUTY_REGULATIONS` | `waste-system.ts#wasteDutyRegulation :869` and `wasteInspectionOutcome :1114` | engine-internal only |

## Duplicate-registration check

`name:` literals counted in `src/farmbench/tools/`: `apply_manure`, `activate_pollution_rider`, `sell_bulk_lot`, `manage_manure`, `get_mmp_status`, `get_waste_status`, `collect_waste`, `contain_spill`, `get_spill_status` — exactly **one** registration each. No placeholder or shadow registration for these names.

## Findings roll-up

- **High:** F-WD-01 (dual spill-liability settlement), F-WD-02 (rider cap not consumed).
- **Medium:** F-WD-03 (`collect_waste` non-idempotent).
- **Low:** F-WD-04 (stale identity/work-order premise), F-WD-05 (`contain_spill` duty-selector schema parity), F-WD-06 (unmodeled spreader-capacity guard).
- **Critical:** none.

## Resolved since prior audit (source-verified, not re-reported)

Prior F-01 (unobtainable rider) — now a registered priced tool; prior F-03 / M-05 (hardcoded invariant caps) — both invariant modules now import the exported caps; Night generation/inspection callers confirmed live; guardrail helpers `manureStorageSafe`/`manureReconciliation` confirmed live; prior M-09 rider path confirmed priced. The remaining rider defect is the distinct cap-consumption issue F-WD-02.

## Limits

- No fixed-seed 365-day run: technical repeatability and entity economics remain **Not verifiable**/**Not established**.
- No runtime dispatcher probe: schema admission is inferred from `exportToolSchemas`/`availableToolsForState`/`validateToolArgs` source, not observed at runtime.
- Source arithmetic proves constant values, integer-cent postings, idempotency stamps and invariant bounds; it cannot prove that a provider-visible call sequence reaches terminal state.
