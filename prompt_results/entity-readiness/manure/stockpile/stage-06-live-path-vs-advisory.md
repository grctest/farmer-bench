# Stage 6 — Live path versus advisory

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Pass.**

## Public tool / action and exact schema

- `manage_manure action=status|haul|sell|pile|turn|apply|register` — `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` (closed schema, `field_work`, `M/A/E`).
- `apply_manure`, `activate_pollution_rider`, `sell_bulk_lot` — `src/farmbench/tools/registry/manure.ts#manureToolEntries`.
- All are provider-visible (`registry.ts#providerVisibleTools:968`) with exported schemas (`registry.ts#exportToolSchemas:1157`); none is marked `placeholder` or `agentSafe: false`.

## Registration and availability predicate

Single registrations (registry `TOOL_BY_NAME:908` throws on duplicates), no `available` predicate for the manure tools, `field_work`/`markets`/`operations` admitted by `availableToolsForState` (`registry.ts:1054-1088`). `dry_run` is admitted for `field_work` and `markets` (`DRY_RUN_DOMAINS`, registry.ts:235-247) and runs the real handler on a `structuredClone` without committing (`tools/dry-run.ts#invokeDryRun`).

## Live-path evidence table

| Helper | Claimed role | Live caller (exact) | Evidence |
|---|---|---|---|
| `advanceManureStorageNight` | Night fill/clamp/cure | `src/farmbench/engine/finance-system.ts#createFinanceSystem:186` — unconditional in the fixed Night composer, before `covenantsNight` (:192). | source-verified |
| `manureReconciliation` | Single fill authority | `manure-storage.ts#advanceManureStorageNight:568`; `manage_manure status` (`tools/registry/manure-storage.ts:221`); `daysToFull` (`:714`); `manureAlerts` (`:1215`). | source-verified |
| `dailyManureKg` | Labelled estimator / days-to-full fallback, **not** settlement authority | `manage_manure status` (`:219`, label `calibrated_per_head`); `daysToFull` (`:715`); no Night caller. | source-verified |
| `manureStorageSafe` | Freeboard safety | `src/farmbench/tools/registry/manure.ts#applyManure:617-633` (spread efficacy/violation) and `manure-storage.ts#manureAlerts:1199-1213`. | source-verified |
| `manureAlerts` | Fill/freeboard/cadence/turn alerts | `src/farmbench/engine/observe-views.ts:5062` (spread into `buildObservation`) and `manage_manure status` (`tools/registry/manure-storage.ts:211`). | source-verified |
| `mmpCadenceView` | MMP due/penalty readout | `manure-storage.ts#manureAlerts:1225`, `manage_manure status` (`:253`), `observe.ts#manureReadinessObservation:3857`. | source-verified |
| `mmpCadenceStatus` | Cadence detail | `src/farmbench/engine/manure-management.ts#manureManagementStatus:269` (new per prompt notes). | source-verified |
| `pollutionRiderPremiumCents` | Rider premium | `tools/registry/manure.ts#activate_pollution_rider:878`; `observe.ts:3879`. | source-verified |
| `chargeWasteDuty` | Waste duty cash charge | `tools/registry/operations.ts:259` (`container_return`), `:410` (`spill_cleanup`); `waste-system.ts:724` (inspection), `:1049` (unsafe forage). **No `manure_storage` caller** (M-02). | source-verified |
| `applySoilAmendment` | Compost land return | `manure-storage.ts#applyFinishedCompost:1006` (delegates, does not reimplement). | source-verified |
| `sellBulkLot` settled-lot branch | Pre-settled haul retirement | `tools/registry/manure.ts#sellBulkLot:69-89`. | source-verified |
| `manureFacilityNavValueCents` | NAV structures bucket | `src/farmbench/engine/scoring-nav-helpers.ts:46`, consumed by `scoring.ts` per `lat.md/scoring.md:29`. | source-verified |

## Handler → engine mutation → persisted state

- The Night authority is `advanceManureStorageNight` → `withStorage` → `ExtendedSystemsState.manureStorage` (`manure-storage.ts:216-222, :678-700`); the dispatcher commits replacement state only after guards (`tools.md:20-23`), and `runTick` asserts invariants (`tick.ts:117`).
- A helper that is only re-exported is **not** counted as a live loop here: e.g. `src/farmbench/public/engine.ts:446` and `public/engine-operations.ts:241` re-export `deadStockDeadlineHours`, but its live callers are `livestock-husbandry.ts:1572`, `predation.ts:837` and `observe-views.ts:1609`, not the re-export.

## Observation / alert

- `manage_manure status` publishes both estimator labels so an agent can distinguish the calibrated per-head estimate from the herd-pool-delta settlement figure (`tools/registry/manure-storage.ts:217-222`).
- `observe.ts#manureReadinessObservation:3847+` derives every number from persisted state and validated tool references (`get_mmp_status`, `manage_manure`, `get_manure_applications`).

## Ledger / NAV settlement

- Only live callers post cash; `dailyManureKg`, `daysToFull`, `manureReconciliation`, `manureAlerts` and `mmpCadenceView` are pure reads and post nothing. The Night fill itself does not credit revenue; overflow fine and cure labour post through `pay()` (`manure-storage.ts:593-599, :660-667`).

## "Resolved since prior audit" (historical)

- Prompt post-remediation claims cross-checked as **current**: Night path live from `finance-system.ts`; guardrail helpers live; single generation authority with labelled estimators; facility condition decays (`finance/structure-wear-night.ts:33-46`); MMP filing invariant relaxed; construction-review notice maps to `file_report`; setbacks/winter gates live. Prior audit stage 6 (historical `stages.md:12`) was Pass.
- No runtime probe was performed; "live" here means a static caller chain from a registered handler or Night composer, not an executed invocation.
