# Verification record — manure management plan (`mmp`)

## Method and evidence frame

- **Method:** source-first static audit. Derived findings from current `src/` and the allowed design docs (`lat.md/*.md` excluding `lat.md/tests/**` and `lat.md/.cache/**`, root `README.md`, `CHANGELOG.md`). No `bun test`, no full check chain, no CI gate, no live model/provider API.
- **Evidence frame (recorded, not executed):** fixed seed `1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks / four phases/day. No fixed-seed dispatcher probe was authorized, so **runtime behavior was not re-probed**; there are no `runtime-probed` claims in this report.
- **Labels used:** **source-verified** for every current statement; **historical** for prior-audit text in the target folder; **committed-artifact** only where a `CHANGELOG.md` entry is mentioned as such and explicitly not used as current-state proof.
- **Verdict:** Partially functional — technical support partial, economics not established. Findings: Critical 0 · High 2 · Medium 4 · Low 8 (total 14).

## Design docs read (intent)

`lat.md/environmental-systems.md` (Manure management, Manure application, Waste handling, Manure storage and valorization), `lat.md/compliance-trade.md` (Compliance filings), `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/land-water.md`, `lat.md/crops.md` (nutrient sections), `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/invariants.md`, `lat.md/validity.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not consulted for status; `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Current source files inspected (reality)

| Area | Files / symbols |
|---|---|
| MMP authority | `src/farmbench/engine/manure-management.ts` — constants `:17-28`, `MMP_CALIBRATED_FRAMEWORK:63-76`, `mmpCadenceWindow:98-142`, `mmpApplicable:144-146`, `mmpConstructionPermitRequired:148-150`, `mmpCadenceStatus:152-180`, `manureManagementStatus:204-325`, `manureManagementAnnualFeeCents:328-341`, `manureManagementAnnualFeeDueYears:344-357`, `mmpConstructionPermitFeeCents:375-386`, `mmpPIndexUpdateDue/mmpSoilTestDue/mmpSoilSamplesRequired/mmpAnniversaryMonthDue:389-443`, `syntheticNmpThresholdEnforcementStatus:445-448` |
| Filing / deadlines | `src/farmbench/engine/compliance.ts` — MMP constants `:564-583`, `recordConstructionReview:610-620`, `sweepMmpDeadlines:628-777`, violation prices `:796-826`, `complianceRequirements:919-1024` (MMP rows `:992-1010`); `src/farmbench/engine/finance/lending-night.ts:126` |
| Live status read | `src/farmbench/tools/registry/compliance.ts#get_mmp_status:774-798`, `#file_report:480-547`, `#fileManureManagementPlan:65-277` |
| Storage / mass | `src/farmbench/engine/manure-storage.ts` — `MANURE_STORAGE_KINDS:89-93`, compost caps `:102-113`, `ManureFacilityRecord:118-124`, `pay:252-298`, `registerManureFacility:343-391`, `herdManureKg:394-401`, `removeManureFromPool:404-440`, `manureReconciliation:447-466`, `drawManureFromStorage:472-506`, `dailyManureKg:528-536`, `advanceManureStorageNight:559-701`, `haulsForYear:733-740`, `haulManure:747-859`, `buildCompostPile:862-933`, `turnCompost:936-982`, `applyFinishedCompost:985-1153`, `manureAlerts:1169-1268`, `mmpCadenceView:1290-1360`, `mmpOverduePenaltyCents:1363-1368` |
| Application gates | `src/farmbench/engine/manure-application.ts` — winter rules `:118-158`, `manureVarianceActive:182-192`, `manureWinterSpreadAssessment:204-280`, volatilization `:282-288`, `calculateManureNutrients:456-547`, `MANURE_SETBACK_M:560-564`, `MANURE_SETBACK_FT:573-579`, `manureSetbackMetres:603-629`, `manureSetbackCheck:646-703` |
| Spread handlers | `src/farmbench/tools/registry/manure.ts#applyManure:215-832`, `#manureToolEntries:837-936`, `#sellBulkLot:47-174`, `#activate_pollution_rider:853-923`; `src/farmbench/engine/soil-amendments.ts#applySoilAmendment:222-366` |
| Waste duties | `src/farmbench/engine/waste-system.ts` — cadence/deadlines `:39-70`, `wasteCollectionDue/nextCollectionDay/collectionMissed:135-173`, `chargeWasteDuty:190-215`, `deadStockConditionSeverity/deadStockDeadlineHours:361-389`, `manureStorageSafe:450-468`, `advanceWasteNightTick:487-759`, `WASTE_DUTY_REGULATIONS:814-866`, `pollutionLiabilityCents:929-945`, `wasteInspectionOutcome:1079+` |
| Night / tick | `src/farmbench/engine/finance-system.ts#createFinanceSystem:160-193` (`advanceManureStorageNight:186`, `structuresWearNight:161`); `src/farmbench/engine/finance/structure-wear-night.ts:12,33-49`; `src/farmbench/engine/tick.ts#runTick:83-120` |
| Observation | `src/farmbench/engine/observe.ts#manureReadinessObservation:3847-3952` (called `:4024`, attached `:4371`); `src/farmbench/engine/observe-views.ts:5062`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:4512-4520`, `#noticeEnablingTool:4562-4581`; `src/farmbench/tools/registry/observe.ts#get_manure_applications:1143-1177`; `src/farmbench/tools/registry/field-work.ts#scout_field:973-985` |
| Tool surface | `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:133-209`, `TOOL_BY_NAME:908-917`, `providerVisibleTools:968-970`, `availableToolsForState:1054-1088`, `aliasExpandedSchema:416-432`, `REQUIRED_TOOL_ARGS:491-608`, `DRY_RUN_DOMAINS:235-247`, `exportToolSchemas:1157+`); `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries:120-372`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:270-344`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1084-1183+`, `#invokeTool:948-962`, post-commit invariant `:1620` |
| Invariants / scoring | `src/farmbench/engine/state/manure-invariants.ts:27-125,128-320,322-375`; `src/farmbench/engine/state/invariants.ts:127-201,675-679`; `src/farmbench/engine/state/invariants-extra.ts:1376-1465,2983-3004`; `src/farmbench/engine/scoring.ts:784-796,822-877,995-1006,1405-1407`; `src/farmbench/engine/scoring-nav-helpers.ts:12-21,27-40,46-58,64-73`; `src/farmbench/engine/ledger.ts#postLedgerEntry:150-190`, `#accountBalanceCents:418-435` |
| State types | `src/farmbench/engine/state/manure-state.ts:10-110` |

## Caller searches performed (helper liveness)

- `manureManagementStatus` → `tools/registry/compliance.ts:78,795`, `tools/registry/manure.ts:331`, `engine/manure-management.ts` itself; **live**.
- `mmpCadenceStatus` → `manure-management.ts:269` (called by `manureManagementStatus`); **live**.
- `mmpCadenceWindow` → `manure-management.ts:252,349`, `compliance.ts:640,997`, `manure-storage.ts:1295`, `tools/registry/compliance.ts:268`; **live**.
- `advanceManureStorageNight` → `finance-system.ts:186`; **live Night caller**.
- `sweepMmpDeadlines` → `finance/lending-night.ts:126`; **live Night caller**.
- `manureAlerts` → `observe-views.ts:5062`, `tools/registry/manure-storage.ts:211`; **live**.
- `manureReconciliation` → `manure-storage.ts:568` (Night fill), `tools/registry/manure-storage.ts:221` (status); **live guardrail caller**.
- `manureStorageSafe` → `tools/registry/manure.ts:617-633` (spread path), `manure-storage.ts:1199-1213` (alerts); **live guardrail caller**.
- `manureVarianceActive` → `tools/registry/manure.ts:483`, `manure-storage.ts:1072`; **readers live, writer absent (MMP-H1)**.
- `chargeWasteDuty` → four callers, none for `manure_storage` (MMP-M2).
- `deadStockConditionSeverity` → `livestock-husbandry.ts:1568`, `observe-views.ts:1601`, `predation.ts:833`; **live**, but the Night waste gate uses fixed `0.5` (MMP-L5).
- `applySoilAmendment` → `manure-storage.ts#applyFinishedCompost:1006`; **live land-return delegation**.
- `complianceLiabilityNavValueCents` → `scoring.ts:835` → `obligations` → `navLiabilityTotalCents:1405`; **live NAV double-count (MMP-H2)**.
- Registry name uniqueness is enforced at module load by `TOOL_BY_NAME` (`tools/registry.ts:908-917`); no duplicate `name:` for the MMP tools was found.

## Checks explicitly performed

- **Exact constants:** 500 AU (`manure-management.ts:17`), 25,000¢ initial fee (`:19`), 15¢/AU (`:21`), min 1,500¢ (`:23`), cap 50,000¢ (`:25`), retention 5 years (`:28`), late penalty 10% (`compliance.ts:568`) with 45,000¢ cap (`:571`), `MAX_MANURE_FACILITIES=12` (`manure-storage.ts:111`), `COMPOST_TURNS_REQUIRED=3`/`CURE_DAYS=60`/`FINISHED_SHARE=0.55` (`:102-104`), setback 30/30/90 m and 200/50/800 ft (`manure-application.ts:560-579`).
- **Integer quantities / id uniqueness:** `kg`/`feedstockKg` are `Number.isSafeInteger` (`manure-storage.ts:764,876`); haul/compost/lot ids use clock + sequence + `uniqueNoticeId` (`:605-608,788-799,820-825,909-910`); filing ids use year + high-water suffix (`tools/registry/compliance.ts:185-187`); invariant rejects duplicate ids (`manure-invariants.ts:196-198,278-294`).
- **Caller-controlled economics:** catalog/provisional price only (`tools/registry/manure-storage.ts:266-282`), state-derived AU (`tools/registry/manure.ts:328-332`), caller AU/weather/variance flags echoed as `ignoredArgs` (`:333-338,453-482,540-556`; `waterClass`/buffer echo gap MMP-L8), no caller nutrient values (`manure-application.ts:456`).
- **Idempotency:** dispatch idempotency key = `callId` + content hash (`runner/dispatcher.ts:921-962`); one-shot stamps `mmp_penalized:<year>` (`compliance.ts:647`), `construction_review_checked:<year>`, `waste_*` stamps (`waste-system.ts:516,628,722`), soil-amendment same-day replay no-op (`soil-amendments.ts:254-263`).
- **Schema parity:** `manage_manure` has a hand-written closed schema (`additionalProperties:false`); `apply_manure` is generated with no required-arg declarations (MMP-M3); snake aliases `facility_id`/`windrow_id` are not in the alias table (MMP-L2).
- **NAV buckets:** `manureFacilityNavCents` and `complianceLiabilityNavCents` are optional audit fields with basis labels (`scoring.ts:95-97,145-146,224-230`); the facility value is inside `structures` once (`:789-796`), the fee liability is inside `obligations` (`:835-837`).

## Limits (explicit)

- No dispatcher probe, no test run, no 365-day or second-season execution; **repeatability, terminal-state reachability and entity profitability are not established**.
- Source arithmetic can prove the NAV double-count and read the exact fee values, but it cannot prove that a specific seed's filing deadline is reached, that a spread work order binds, or that no harness fault occurs.
- Dated artifacts (`CHANGELOG.md`, committed reports, `docs/reference/*`) are not proof that today's source behaves identically; they were not used as current-state evidence.
- Findings about waste duties, dead stock and spreader capacity (MMP-M2, MMP-L4, MMP-L5) are reported only where the MMP entity's mass, freeboard or compliance path directly depends on them, per the scope guardrail.
