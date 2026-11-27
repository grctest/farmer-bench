# Verification — maintenance-shop farmer

## Documents and source read

- Prompt: `prompts/45-maintenance-shop-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/shop.ts` (`shopToolEntries` :28-88), `src/farmbench/tools/registry/machinery.ts` (`machineryToolEntries`), `src/farmbench/tools/registry/machinery-repair.ts` (`repairToolEntries`), `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/registry/finance.ts` (`get_upkeep` :518-540), `src/farmbench/engine/shop.ts` (`orderParts`, `onHandParts`, `maintenanceDue` :196/:204/:214, `openRepairJob`, `completeRepairJob`, `shopAlerts` :371-395, `DEFAULT_SHOP_BAY_HOURS` :35/:90), `src/farmbench/engine/machinery.ts` (`repairDowntimeDays`, `readyTickAfterDays`, `machineMaintenanceCostCents`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `fullConditionValueCents`, `withRecomputedResale`, `repairQuoteCents`, `dealerRepairQuoteCents`, `machineSaleQuoteCents`, `machineFuelBurnL`, `coldStartFailureRisk`, `machineryNeglectUpliftWithLedger`), `src/farmbench/engine/machinery-system.ts` (`createMachinerySystem`, `applyMachineOdometer` :303, `applyMachineLayUp`, `machineryLedgerDebtPoints` :949-950), `src/farmbench/engine/events.ts:506`, `src/farmbench/engine/fuel-pricing.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts` (:458), `src/farmbench/engine/state/invariants.ts`.

## Evidence classes used

- **source-verified** for registry, handler, engine, Night and scoring claims, including boolean-only due truth, ruleset gates, fixed bay cap and stale resale.
- **committed-artifact** for published profitability flags.
- **historical** for prior v4 material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check before treating MSH-05/06/08/12 as open.
- Preventive-vs-reactive economics, exact breakdown cadence and `standard`/`realism_v1` NAV differences remain unresolved without a runtime probe.
