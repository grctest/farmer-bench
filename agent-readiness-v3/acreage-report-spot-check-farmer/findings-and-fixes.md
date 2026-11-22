# Findings and fixes — acreage-report and spot-check farmer (v3)

Severity-ranked current findings, current status of earlier (v2) findings, and exact file/symbol fixes. All findings are derived from current code and seed-1 dispatcher probes; no line number was copied from a prior audit.

## Severity-ranked findings

### AR-01 — HIGH — NEW — read-only spot check contradicts settlement

- **Where:** `src/farmbench/tools/registry/finance.ts#get_fsa_payment:1181-1189` (planted acres from standing crop only; `spotCheckRequested = spotCheck === true || filed !== null`). Settlement uses `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop:714-741` (standing, then field history, then base acres) at `programs.ts:969-975`.
- **Effect:** an accurate 20-acre corn filing with no standing crop produced `ACREAGE_SPOT_CHECK_FAILED` (`plantedAcres: 0`, `variancePct: 100`) from the readout even though Day-215 settlement accepts the same report via base-acre evidence. The check also fires without `spotCheck: true` whenever a report exists. Tool code `ACREAGE_SPOT_CHECK_FAILED` differs from the settlement notice `FSA_SPOT_CHECK_FAILED` (`programs.ts:986`).
- **Fix:** call `fsaPlantedAcresForCrop(state, crop, state.clock.yearIndex)` in `get_fsa_payment`, include its `source` in `data`, make the check strictly opt-in (`spotCheck === true`), keep filed/planted/variance as an always-on summary, and use one canonical code across tool and notice.

### AR-02 — HIGH — NEW — two crop elections block all later programme stacking

- **Where:** `src/farmbench/tools/registry/programs.ts#NON_PROGRAM_PREFIXES:126-134` omits `fsa_election_day:` and `fsa_acreage_day:`; those keys are written at `programs.ts:608-635`. `src/farmbench/engine/programs.ts#normalizeProgramId:46` collapses both to the same base, and `#programStackingConflict:85` treats equal normalised ids as conflicts. The gate is called at `programs.ts:381-392` (cost-share) and elsewhere.
- **Effect:** after PLC corn + ARC soybean, `apply_grant eqip acres 10 approved true` returned `PROGRAM_CONFLICT` with the bookkeeping keys in `conflictsWith`. A normal multi-crop FSA file cannot take EQIP/CRP.
- **Fix:** add both prefixes to `NON_PROGRAM_PREFIXES`, or move election/report days into a typed `programsState` field; return normalised ids in `conflictsWith`; verify with a two-election probe that EQIP returns `OK`.

### AR-03 — HIGH — NEW — ARC readout uses PLC shortfall math

- **Where:** `src/farmbench/tools/registry/finance.ts#get_fsa_payment:1171-1174` computes one shortfall-based payment for every election; benchmark fields are appended at 1192-1201 without affecting `paymentCents`. Settlement uses `src/farmbench/engine/programs.ts#arcPaymentCents:227-247` via `#postFsaArcPlc:1007-1017`.
- **Effect:** with benchmark 180,000c/acre, spot 477c and APH 180, the tool quoted 0c while Night posted 306,000c. The agent cannot plan or reconcile cash.
- **Fix:** branch on `election === 'ARC'` and call `arcPaymentCents` with the same `benchmarkRevenueCentsPerAcre` (funds key `fsa_arc_benchmark_<crop>`) and `actualRevenueCentsPerAcre = spot * aph` used by settlement.

### AR-04 — MEDIUM — still-open — document closure has no live surface

- **Where:** `src/farmbench/engine/programs.ts#programDocumentClosure:525-540` has no live callers (only `src/farmbench/public/engine.ts:720` and `src/farmbench/public/engine-finance.ts:226` re-exports). No closure tool exists in the 401-tool registry; `file_report` (`src/farmbench/tools/registry/compliance.ts:437`) is compliance-only and returned `OK, penaltyCents: 0` for a bogus `program_documents` type.
- **Effect:** the documented stage cannot be executed or verified; FSA payment does not gate on closure (`postFsaArcPlc:947-977`).
- **Fix:** add a `close_program_documents` tool that calls the engine closure over typed required-document state, store closure status on `programsState`, surface an enabling alert, and either gate payment on a minimal closure set or remove the design claim. Populate `requiredDocuments` in shipped definitions so `MISSING_DOCUMENT` is reachable for cost-share as well as disaster.

### AR-05 — MEDIUM — still-open — calibrated FSA rules are dead code

- **Where:** `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS:219`, `#FSA_CALIBRATED_RULES:227`, `#fsaSignupOpen:239`, `#fsaSequestrationCents:250`, `#fsaNetPaymentCents:256` have no callers outside their module. Live paths use `src/farmbench/engine/programs.ts#FSA_PLC_REFERENCE_CENTS:118`, `src/farmbench/tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS:120`, and no sequestration (`postFsaArcPlc:997-1017`).
- **Effect:** 2026 reference prices (corn 442 vs live 370) and the 5.7% cut never reach a payment; documented calibrated economics are misleading.
- **Fix:** replace live references with the calibrated table, route gross through `fsaNetPaymentCents`, enforce or explicitly disclaim `fsaSignupOpen`, and align `lat.md/information-programs.md#Programs` with whatever is live.

### AR-06 — MEDIUM — NEW — ARC benchmark is unverifiable and one-year only

- **Where:** `src/farmbench/tools/registry/finance-filings.ts#record_arc_benchmark:200-279` accepts agent-supplied `yields` and `priceCentsPerBu`; `src/farmbench/engine/programs.ts#recordArcBenchmark:874-921` requires `firstYear >= 0`, so three years at year 0 fail (`VALIDATION_ERROR` in probe).
- **Effect:** benchmark (and therefore payment) can be manufactured; `#olympicAverageYield:826` never trims a high/low in the first season. Probe: yields `[200]` at 900c produced a 306,000c payment unrelated to planted history.
- **Fix:** validate yields against `state.programs.aph[crop]` and recorded field history with a bounded tolerance; require at least three existing history years for Olympic averaging, or mark one-year benchmarks as provisional and exclude them from payment settlement.

### AR-07 — MEDIUM — NEW — CRP enrollment bypasses stacking gate

- **Where:** `src/farmbench/tools/registry/leases.ts#enroll_crp:840-897` appends `crp:<parcelId>` with no `programStackingAllowed`/`programStackingConflict` call; EQIP's `conflictsWith: ['crp']` (`src/farmbench/tools/registry/programs.ts:97`) is checked only when EQIP is applied after CRP.
- **Effect:** EQIP + CRP can coexist if CRP is enrolled second; exclusivity is one-sided. Probe reached the parcel/lease validation (`VALIDATION_ERROR`) before the conflict could be observed in seed 1, so this is source-verified.
- **Fix:** call `programStackingAllowed([...stackableApplications(applications), 'crp:' + parcelId])` in `enroll_crp` and return `PROGRAM_CONFLICT` with normalised ids.

### AR-08 — LOW — NEW — perpetual pending notice

- **Where:** `src/farmbench/engine/finance/compliance-night.ts:152-167` emits `PROGRAM_APPLICATION_PENDING` for any non-empty applications array.
- **Effect:** hundreds of identical notices per 365-day run, including after settlement; dilutes genuine FSA notices in `Observation.notices`.
- **Fix:** gate on an unresolved application seam, or emit once at application time.

### AR-09 — LOW — still-open — FSA dues missing from observation; read-only enabling tool

- **Where:** `src/farmbench/engine/observe.ts#namedDeadlines:1608-1771` omits FSA dates; `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines:118-120` lists them with `get_fsa_payment` as the day-215 enabling tool.
- **Effect:** agents must call `get_upcoming_obligations` to learn dues, and the payment hint names a calculator rather than an action.
- **Fix:** add FSA deadlines to `namedDeadlines` with `apply_grant` / `file_acreage_report` enabling tools, and describe the day-215 payment as an automatic Night settlement.

### AR-10 — INFO — FIXED — verified prior fixes

Current code and probes confirm: (1) `fsaEligibility` called from `apply_grant` (`programs.ts:561`), day-30 deadline enforced (`programs.ts:518`, returns `DEADLINE_PASSED` at day 31); (2) post-harvest payment no longer voided (`fsaPlantedAcresForCrop:714`, field-history/base-acre fallback); (3) same-crop ARC/PLC double election rejected with `PROGRAM_CONFLICT` (`programs.ts:545-599`, engine `#programStackingConflict:70`); (4) cost-share through `evaluateExtendedProgram` with reachable `PRACTICE_BEFORE_APPROVAL`/`PROGRAM_CONFLICT` (`programs.ts:400`, definitions at 88-117); (5) EQIP cost-share math disclosed in description and result (`programs.ts:199`, 489-495); (6) recoverable codes map to `rejected` (`registry-types.ts#toolStatusForCode:285`); (7) acreage report key/idempotency works (`finance.ts#file_acreage_report:1287`, `programs.ts#acreageReportKey:623`); (8) Day-215 ledger posting and grant receipt settlement are live (`lending-night.ts:92`, `transfers-night.ts#grantReceiptsNight:149`).

## Status of v2 findings (associated scenario: certified-organic-ecosystem-farmer stage 6)

| v2 ID | Summary | Current status |
|-------|---------|----------------|
| CE-3 | ARC/PLC double election accepted; stacking conflict set inert | FIXED for same-crop ARC/PLC (`normalizeProgramId` + `arcPlcElection`); NEW defect AR-02 remains for multi-crop bookkeeping keys. |
| CE-2 | Day-215 spot check required standing crop, so harvest voided payment | FIXED (`fsaPlantedAcresForCrop` fallback to field history then base acres). |
| CE-5 | `PRACTICE_BEFORE_APPROVAL` / `PROGRAM_CONFLICT` unreachable for cost-share | FIXED (cost-share now runs through `evaluateExtendedProgram`). |
| CE-7 | Recoverable program codes surfaced as generic errors | FIXED (`toolStatusForCode` now returns `rejected` for known non-harness codes). |
| CE-13 | EQIP paid half the advertised rate without disclosure | FIXED (description and result now disclose cost-share math). |
| CE-14 | Provisional disaster rates pay $0 silently | Partially fixed: disclosed in tool description and `RATES_PENDING` result; rates still 0 by design. |
| CE-10 | `FSA_ENROLMENT_DEADLINE_DAY` 30 vs tool deadline 306 mismatch | FIXED (tool uses the engine constant; day 31 returns `DEADLINE_PASSED`). |
| v2 item 2 (`fsaEligibility` dead) | `fsaEligibility` never called | FIXED (called from `apply_grant`). |
| v2 item 8 (unused helpers) | `programApproved`, `allocateExtendedPrograms`, `crpEnrollmentEffects` unused | Still open (callers only in public barrels); `programApproved` also noted in stage 5. |

## Consolidated fix order

1. AR-01, AR-03: make `get_fsa_payment` use the same evidence and payment functions as Night settlement.
2. AR-02, AR-07: exclude bookkeeping keys from stacking checks and add the gate to `enroll_crp`.
3. AR-04, AR-05, AR-06: expose document closure; switch to calibrated FSA prices/sequestration; bind ARC benchmarks to real history.
4. AR-08, AR-09: reduce notice noise and surface FSA dues in `Observation`.
