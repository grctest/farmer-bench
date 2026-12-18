# The baler and hay equipment (`baler_hay_equipment`) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Verdict | Summary |
|---|---|---|
| Technical support | Functional with medium caveats | The baler is source-wired end to end: catalog identity/prices/7-day lead, 75 hp tractor pairing, both distinct bale operations, moisture-derived forage settlement, combustion risk, storage/feed/sale loop, wear/service/breakdown/repair, lay-up/cold-exposure, resale and auction. Caveats: a dead duplicate baler-calibration branch, no persisted bale density/size setting, and two NAV-at-acquisition discontinuities. |
| Economic viability | Not established | No fixed-seed 365-day run was executed (runtime not re-probed). Source arithmetic shows a used purchase mints ~761,250¢ of NAV against 1,837,500¢ paid, and a new unit drops ~25% in NAV on the first conditioned write. |

## Scope and persona

One machine entity: `baler_hay_equipment`, a T1 tractor-drawn baler with `bale_straw` and `bale_forage`, 75 hp required, 1.5 m working width, 7-day new lead, absent from the opening fleet. The persona is an agent running a 365-day season to put up saleable/feedable hay with one baler package; forage moisture, weather, storage, tractor and a custom-hire contractor are in scope only where baling depends on them.

- **Ruleset / opening:** standard ruleset, canonical `standard` opening (empty seed), 365-day horizon.
- **Seed:** none consumed — this is a **source-only** audit. No dispatcher probe was authorized or run; runtime behavior is **not re-probed**.
- Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical** in the stage documents.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, moisture and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the forage enterprise](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.

## Resolved since prior audit (do not re-report as open)

Source re-verification in this pass confirms the following are resolved (per the prompt's post-remediation notes and current source):

- **COMMON-06** — `recommendationId` is admitted on the closed `buy_machine` schema with its `recommendation_id` alias (`src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `src/farmbench/tools/registry-types.ts` alias table).
- **COMMON-08** — `lay_up_machine` returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes and the Night lay-up posts one 8,500¢ ledger line (`src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`).
- **Invariants at effect/tick boundaries** — `assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts` (line ~1620) and on every tick in `src/farmbench/engine/tick.ts#runTick`.
- **F-EQ-02** — `applyMachineOdometer` runs unconditionally on every phase, every ruleset (`src/farmbench/engine/machinery-system.ts`, called at line ~671).
- **Bale/forage loop** — live via `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (graded forage inventory + baler-calibration quality) and `src/farmbench/engine/crop-operations.ts` straw-bedding conversion.
- **BH-COLD-CAP (prior)** — resolved: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced in `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line ~2643), on top of the 8%/night cap and per-night decay in `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`.
- **BH-WET-FUEL (prior)** — resolved for the baler: `src/farmbench/engine/scheduler/index.ts#reverseWorkOrderCosts` reverses the posted fuel/wear ledger entries when `applyForageWorkOrderCompletion` blocks a curing windrow; the baler has no onboard tank to physically drain.

Historical leads NOT re-probed: none retained as open; all four prior Medium items were re-derived from current source (two resolved above, two carried forward with new evidence — see `findings-and-fixes.md`).

Back to top.
