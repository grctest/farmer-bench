# Verification — cow farmer

## Probes executed

None. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was run (no explicit operator authorization). All runtime outcomes are **not re-probed**. Horizon-fit statements are **source-verified arithmetic** (305-day lactation + dry period and ~283-day gestation fit one 365-day horizon), not evidence of dispatcher success.

## Evidence classes

| Label | Use in this pack |
|---|---|
| source-verified | Every cited `src/` symbol and non-test `lat.md/` doc read |
| committed-artifact | Published scripted-year reference (`README.md:3–5`, `docs/reference/scripted-year-baseline.json`) |
| runtime-probed | Nothing |
| historical | Prior audit docs used only as leads; not treated as current status |

## Symbol checks (source-verified present)

`dailyMilkKg` (`engine/dairy-operations.ts:62`), `dairyTankTick` (`:343`), `shouldDryOff` (`:539`), `milkComponentPricing` (`:727`), `CALIBRATED_DAIRY` (`engine/calibrated-livestock.ts:132`), `woodLactationYieldLbPerDay` (`:156`), `dairyDryOffDue` (`:241`), `advanceGestation` (`engine/livestock-breeding.ts:61`), `advanceReproductionNight` (`engine/advanced-reproduction.ts:214`), `runHealthDiagnostic` (`engine/herd-health-programme.ts:200`), `manageLivestockHusbandry` (`tools/livestock/registry-livestock-husbandry.ts:81`), `evaluateRation`/`rationSwitchPenalty` (`engine/livestock-ration.ts:194,380`), `weightAtAgeKg` (`engine/livestock-growth.ts:153`), `reserveCoverageDays`/`dailyMortality` (`engine/livestock-reserves.ts:272,194`), `applyForageWorkOrderCompletion` (`engine/forage.ts:948`), `manureManagementStatus` (`engine/manure-management.ts:107`), `manureSetbackCheck`/`manureWinterSpreadAssessment` (`engine/manure-application.ts:630,205`), `advanceManureStorageNight` (`engine/manure-storage.ts:444`), `manureToolEntries` (`tools/registry/manure.ts:730`), `manureStorageToolEntries` (`tools/registry/manure-storage.ts:27`), `assertManureApplicationRecords` (`engine/state/manure-invariants.ts:17`), `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:356`), `manageLivestockDepth` (`tools/livestock/registry-livestock-depth.ts:163`), `marketsToolEntries` (`tools/registry/markets.ts:216`), `livestockSaleGate` (`engine/livestock-sale-gate.ts:274`), `buildObservation` (`engine/observe.ts:2280`), `assertStateInvariants` (`engine/state/invariants.ts:104`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`), and `createLaborSystem` (`engine/labor-system.ts:719`).

Live callers confirmed: `dairyTankTick` from `engine/livestock-tick.ts:1179`; `dailyMilkKg` from `livestock-tick-helpers.ts:520` and `livestock-cohorts.ts:314`; `woodLactationYieldLbPerDay` from `dairy-operations.ts:70`; `advanceReproductionNight` from `labor-system.ts:690`; `applyForageWorkOrderCompletion` from the work-order completion path; `milkComponentPricing` from the sales handler at `registry-livestock-sales.ts:947`.

Absent as standalone tools (recorded as findings, not stale code): `get_dairy_status`, `cool_tank`, `service_cooler` — they are `manage_dairy` actions in `tools/registry/animal-care.ts` lines 1676–1843.

## Filesystem limitation

`lat.md/navigation.md` returned `Input/output error` on every read attempt; it was not used as evidence. A stable research mirror of `src/farmbench` was used for reads; sizes of heavily cited originals matched the workspace. All citations use workspace paths.

## Design-doc coverage

Read every readable non-test Markdown file directly under `lat.md/`, focusing on `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `v6-remediation.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` were not read.

## Non-modification

No source, test, catalog, configuration, golden/reference or `lat.md/` file was modified. Deliverables exist only in `prompt_results/agent-readiness-v6/cow-farmer/`.
