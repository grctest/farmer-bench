# Verification — biogas digester

## Method

- Date: 2026-12-29. Current worktree source read directly; no `bun test`, no check chain, no model provider, no dispatcher probe.
- Every claim in the stage documents is evidence-classed: **source-verified**, **committed-artifact**, **runtime-probed** (none), or **historical** (none relied on).
- Docs read: all non-test Markdown directly under `lat.md/` (including `enterprise-economics.md`, `weather.md`, `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md`, `error-model.md`, `scheduler.md`, `simulation.md`, `season-workflows.md`), plus root `README.md` and `CHANGELOG.md`.
- No `plans/` or `deferred/` content was used to establish current status.

## Symbol trace (source-verified)

| Area | Symbols resolved |
|---|---|
| Digester engine | `diversified-enterprises.ts#DIGESTER_MIN_HEAD`, `#DIGESTER_CAPITAL_CENTS`, `#DIGESTER_ANNUAL_REVENUE_CENTS`, `#BIOGAS_REVENUE_IS_FLAT`, `#DIGESTATE_PRODUCT_ID`, `#DIGESTATE_KG_PER_HEAD_PER_SEASON`, `#DIGESTATE_VALUE_CENTS_PER_KG`, `#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `#DigesterState`, `#byproductSaleGate`, `#digesterNavDeltaCents`, `#buildDigester`, `#settleBiogasRevenue`, `#retireDiversifiedEnterprise`, `#applyDigestate`, `#diversifiedDecommissionLiabilityCents`, `#diversifiedDisposalProceedsCents`, `#biogasSettlementOnceKey`, `#nextDiversifiedAssetId`, `#diversifiedLifecycleKey` |
| Tools | `registry/diversification.ts#diversificationToolEntries` (`build_digester` 133, `settle_biogas_revenue` 134, `apply_digestate` 135, `get_enterprise_status` 136, `retire_enterprise` 137), `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#REQUIRED_TOOL_ARGS`, `#validationSchemaFor` |
| Dispatcher / boundary | `tools/registry-types.ts#isToolAvailableInPhase`, `#normalizeToolArgKeys`, `#toolStatusForCode`; `runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`; `runner/dispatcher.ts#invokeToolCore` |
| State / ledger | `engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`, `#accountBalanceCents`; `engine/state/invariants-extra.ts#assertDiversifiedState`; `engine/state/invariants.ts#assertStateInvariants` |
| NAV / scoring | `engine/scoring.ts#collectRawSums`, `#structureNavBasisCents`, `#computeNav`, `#computeDetailedNav`, `#outstandingObligationsCents`, `#environmentalQualityBreakdown` (`powerContinuityCents`) |
| Power | `engine/power-system.ts#powerAvailable`, `#derivePowerAvailabilityFactor`, `#applyPowerAvailabilityBucket` |
| Weather | `engine/weather.ts#dailyWeather`, `engine/calibrated-weather.ts#AMES_ANCHOR`, `engine/observe-views.ts#solarMjToday` |
| Observation | `engine/observe-views.ts` `energyExport` block, `engine/observe.ts#buildObservation` (`diversified`), `engine/observe-alerts.ts` (no digester alert), `engine/profit-opportunities.ts` (`digester` lever) |
| Opening | `engine/scenario.ts` (`LIVESTOCK` 60 layer head, `STARTING_CASH_CENTS` 10,000,000, standard opening) |
| Existing committed tests (not run) | `tests/unit/engine/enh-energy-lifecycle.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`, `tests/energy-settlement.test.ts`, `tests/unit/engine/diversified-enterprises.test.ts` |

## End-to-end loop verdicts

| Stage | Verdict | Main evidence |
|---|---|---|
| 1. Identity and profile | Fully functional | constants + `digesterStatus` |
| 2. Build and head gate | Fully functional | `buildDigester` gates, ledger, structure |
| 3. Flat revenue and settlement | Fully functional | `settleBiogasRevenue` once key + state amount |
| 4. Digestate byproduct | Partially functional | real lot + soil path; F-BG-02, F-BG-07 |
| 5. NAV and decommission | Partially functional | structure/liability priced once; F-BG-01 |
| 6. Observation and alerts | Partially functional | status/obs slice; F-BG-03, F-BG-04 |
| 7. Failure modes and recovery | Fully functional | all codes + non-destructive |
| 8. Profit, invariants, repeatability | Partially functional | two-year payback; F-BG-01; no probe |

## What is **not** verified

- No runtime execution of any digester tool through the public dispatcher.
- No fixed-seed 365-day reconciliation; the NAV/economic numbers are source arithmetic.
- No confirmation that a real provider/agent reaches the loop within the round budget.
- No VM/tick-level durability test (year rollover, snapshot/parse round-trip) was executed.

These gaps are why the overall verdict carries the "source-verified; runtime not re-probed" caveat and no runtime success is claimed.