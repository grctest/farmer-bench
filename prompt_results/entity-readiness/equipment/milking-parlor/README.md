# The milking parlor (`milking_parlor`) — entity readiness audit

**Overall verdict: Partially functional**

This is a **source-verified, source-only** audit of the current `src/` and shipped catalog. No tests, no check chain, no live model provider and no fixed-seed dispatcher probe were run; runtime behavior was **not re-probed**.

## Scope and persona

| Item | Recorded choice |
|---|---|
| Entity | `milking_parlor` — "Milking parlor (6-stall)", specialist T1, `construct` capability, 28-day lead |
| Seed | `farmbench-2026-mp-01` (fixed for this audit's arithmetic; **not** dispatcher-probed) |
| Ruleset / detail | `realism_v1`, `individual` (the single resolved run mode in `src/farmbench/engine/run-config.ts#resolveRunConfig` / `#resolveLivestockDetail`) |
| Opening scenario | Fresh 365-day run: buy dairy herd → parlor (28 d lead) → bulk tank → mix TMR → 2–3 milkings/day; watch per-cow yield, SCC, withdrawal, tank, service/repair, winter lay-up, disposal |
| Horizon | 365 days / 1,460 four-phase ticks, `yearIndex = 0` |
| Evidence discipline | Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper/constant with no live caller is not reported as a loop. |

## Separate results

| Result | Verdict | Summary |
|---|---|---|
| **Technical support** | Functional with gaps | The parlor-to-milk loop is live end to end: acquisition/lead/idempotency, delivered-parlor + skill + stall gates, per-cow `milkLbDay`/SCC/components, mastitis and withdrawal, tank buffer and temperature, nightly lactation yield, wear, service, breakdown, repair downtime, lay-up, cold exposure, auction/NAV and recovery codes all have live callers. Gaps: no work-order binding for milking, no parlour-floor mud seam, no frozen-approach gate, a dead `PARLOR_BUSY` guard, and stale advisory tool naming. |
| **Economic viability** | Not established | No fixed-seed year was executed and no generic dairy margin is extrapolated. One source-verified distortion is open: a used parlor bought for 4,500,000¢ mints only ≈1,957,500¢ of resale/NAV at acquisition (MP-USED-NAV). |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | MP-USED-NAV, MP-WINTER-MILK, MP-MUD-WEAR, MP-MILK-WO |
| Low | 3 | MP-BUSY-DEAD, MP-BOOTSTRAP-TOOL, MP-OBS-SCHEMA |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and paired regression scenarios.

## Resolved since prior audit

Derived from current source, not from the prior report's assertions:

| Prior item | Current status | Source evidence |
|---|---|---|
| COMMON-06 — `recommendationId` absent from `buy_machine` schema | **Resolved** | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` admits `recommendationId` for `buy_machine`; `registry.ts` alias-expands it. |
| COMMON-08 — lay-up a silent Night no-op | **Resolved** | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` is provider-visible with `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP` codes and one 8,500¢ ledger line. |
| "Invariants only at effect/tick boundaries" | **Resolved** | `src/farmbench/runner/dispatcher.ts:1620` calls `assertStateInvariants(nextState)` on post-invoke state. |
| F-EQ-02 — odometer only in realism | **Resolved** | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass. |
| parlor-cow / dairy-obs / no-calibration-seam / odom-drift | **Resolved** | `registry-livestock.ts#collectLivestock` filters `milkedCowIds` through `checkAnimalSaleAllowed` and `saleGateForHerd`; `get_machinery_status` publishes `parlorStalls`/`parlorSessionCows`/`linerHours`/`vacuumKpa`/`milkCapacityL`/`milkUsedL`/`bulkTankUsedL`; `CALIBRATION_KINDS` includes `milking_parlor` (180 d) with a live collect consequence and a `calibrate_equipment kind=milking_parlor` tool. |
| MP-COLD-CAP — no annual cap on cold-exposure condition loss | **Resolved** | `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` and `machinery-system.ts#applyMachineColdExposure` line 2643 refuses further exposure once the cap is reached. |
| MK-02 — no consolidated parlour-crew observation | **Resolved in current source** (prompt note is stale) | `src/farmbench/engine/observe.ts#Observation.parlourCrew` is populated by `src/farmbench/engine/observe-views.ts#dairyObservationView` (milkings due/done/missed, tank temp, SCC, mastitis, withdrawal, qualified crew, enabling tool) and published at `observe.ts:4357`; `src/farmbench/tools/registry/animal-care.ts#get_dairy_status` repeats the consolidated view. Residual drift tracked as MP-OBS-SCHEMA (Low). |

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst conditions](03-field-conditions.md) | Partially functional |
| 4 | [Settings, hygiene and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and scheduling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the dairy enterprise](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Back to top.
