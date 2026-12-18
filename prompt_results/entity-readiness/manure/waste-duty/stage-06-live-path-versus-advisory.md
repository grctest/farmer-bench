# Stage 6 — Live path versus advisory

**Verdict: Fully functional for caller wiring; the two callers are double-settling (F-WD-01).**

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| `advanceWasteNightTick` called from `finance/lending-night.ts` | `src/farmbench/engine/finance/lending-night.ts#covenantsNight :149-168`, call at `:168`; reached from `finance-system.ts#createFinanceSystem :192` (Night-only gate `:140-142`) | source-verified | Pass |
| `wasteInspectionOutcome` called from `automation.ts` | `src/farmbench/engine/automation.ts#advanceWasteInspectionNight :452-495`, call at `:495`; reachable via `runNightAutomations :558`, invoked from `scheduler/index.ts#createSchedulerSystem :2307-2314` | source-verified | Pass |
| `wasteInspectionOutcome` also called inside the Night duty path | `waste-system.ts#advanceWasteNightTick :710` | source-verified | Pass (dual path → F-WD-01) |
| `advanceManureStorageNight` called from `finance-system.ts` | `finance-system.ts:186` | source-verified | Pass |
| `manureStorageSafe` has live callers | `manure-storage.ts#manureAlerts :1200` and `tools/registry/manure.ts#applyManure :619`; public re-export at `public/engine.ts:621` | source-verified | Pass |
| `manureReconciliation` has live callers | `manure-storage.ts:568` (Night fill), `:714` (`daysToFull`), `:1215` (alerts), `tools/registry/manure-storage.ts:221` (status) | source-verified | Pass |
| `pollutionRiderPremiumCents`/`activatePollutionRider` are live, not re-export-only | `tools/registry/manure.ts:878,915`; `observe.ts:3879`; `advanceWasteNightTick :555,709` | source-verified | Pass |
| Documented-but-uncalled helper honestly identified | `waste-system.ts:38` labels cadence provisional; `:255-259` labels per-tick cap provisional; `manure-application.ts` labels legacy winter ban as legacy; no documented waste helper is re-export-only | source-verified | Pass |
| Single settlement authority | two independent liability postings for the same spill (see above) | source-verified | **Fail (F-WD-01)** |

## Complete trace

- **Public tools / actions:** none of the Night callers are agent-facing tools; the agent-facing actions (`apply_manure`, `manage_manure`, `collect_waste`, `contain_spill`, `activate_pollution_rider`) mutate state synchronously and are consumed by the Night passes.
- **Registration / availability:** Night systems are assembled by `src/farmbench/engine/systems.ts#createStandardSystems` (`createSchedulerSystem :161`, `createFinanceSystem :205`); `runTick` (`tick.ts#runTick :83-120`) runs them in `CANONICAL_SYSTEM_ORDER :26-43` (scheduler slot 4, finance slot 14).
- **Handler → engine mutation:** Night passes call the same engine helpers as the tool handlers (`wasteNightLiabilityAccrualCents`, `chargeWasteDuty`, `advanceManureStorageNight`, `pollutionRiderFor`), not parallel re-implementations.
- **Scheduler / Night caller:** `runNightAutomations` runs at night in `createSchedulerSystem`; `covenantsNight` → `advanceWasteNightTick` runs at night in `createFinanceSystem`; `advanceManureStorageNight` runs there too at `:186`.
- **Persisted state / invariants:** all Night mutations go through `postLedgerEntry` once-keys and `programsState.applications/funds`; `runTick` always runs `assertSummaryInvariants` (`tick.ts:109`) and `assertStateInvariants` by default (`:116-118`).
- **Observation / alert:** Night notices (`COLLECTION_MISSED`, `SPILL_PENALTY`, `NOTICE_FINE`, `WASTE_INSPECTION`, `MANURE_OVERFLOW`) carry enabling tools and surface through `get_notices`/`buildObservation`.
- **Ledger / NAV settlement:** all charges are ledger-posted; NAV reads the same state (`scoring-nav-helpers.ts#manureFacilityNavValueCents`, `#complianceLiabilityNavValueCents`).

## Notes

- "Helper only re-exported is not an implemented loop" test: `pollutionRiderPremiumCents` is re-exported in `observe.ts` but also **called** there (`:3879`) and in the rider tool (`:878`); `manureStorageSafe` is re-exported publicly but also called in two live paths. No finding for re-export-only helpers.
- The automation path's `wasteInspectionOutcome` call is live but its liability post duplicates the finance path; this is the settlement defect F-WD-01, not a wiring absence.

## Regression scenarios

- Positive: with one recorded uncontained spill, a single Night tick produces exactly one capped, rider-aware `fines` debit and one set of spill notices; a facility at 50% fill advances one day of level without a duplicate generation estimate.
- Negative: with `extendedSystems.waste` absent (minimal state), both Night paths are strict no-ops; with `pollutionRider` absent, `pollutionLiabilityCents` returns the full penalty.
