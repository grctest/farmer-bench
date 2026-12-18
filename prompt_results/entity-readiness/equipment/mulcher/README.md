# The mulcher (`mulcher`) — entity readiness audit

**Overall verdict: Partially functional**

A source-only, source-first audit of the CURRENT `main` working tree at `/workspace/farmer-bench`. No tests were run, no dispatcher/model probe was executed, and no source, catalog, config or `lat.md/` file was modified.

| Result | Verdict | Summary |
|---|---|---|
| Technical support | Substantially present | Exact catalog identity, two distinct operations, provider-visible schemas, buy/lease/used paths, work-order binding, cover termination + biomass N + residue + mulch-before-till bonus, weather/wear/fuel math, service, breakdown, repair, lay-up/cold-start, resale/auction and invariants are all source-wired and reachable. One calibration consequence is an unwired helper (MULCHER-M-01); the two cover-termination authorities disagree on N (MULCHER-M-03). |
| Economic viability | Not established | A used mulcher books NAV ≈261,000¢ against a 630,000¢ purchase (≈59% below price) at acquisition (MULCHER-M-02). No fixed-seed 365-day run was executed, so no profitability claim is made for any seed. |

## Persona and evidence posture

- **Persona.** An agent playing a full 365-day season (4 phases/day, 1,460 ticks) whose goal includes owning or hiring one `mulcher` profitably: read the yard/cash, buy or lease, pair a 75 hp tractor and a qualified operator, watch trafficability and cover biomass, time `terminate_cover`, account for diesel and engine hours, service/breakdown/repair, lay up for winter, then keep/relist/auction.
- **Fixed seed declared (not executed):** `mulcher-audit-seed-1`.
- **Ruleset:** `realism` (the single published realism mode). **Opening scenario:** starter fleet with no mulcher; a 75 hp tractor, an owner operator, adequate opening cash and a `cover_mix` stand exist. **Horizon:** 365 days / 4 phases.
- **Runtime behavior was NOT re-probed.** Per operator instruction the fixed-seed dispatcher probe was skipped; all dynamic conclusions are **source-verified** or **committed-artifact**, never **runtime-probed**. Arithmetic over published constants can prove an NAV/horizon property but cannot prove a dispatcher path succeeds.

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease and used condition](02-acquisition-cash-lease-used.md) | Fully functional (economic caveat MULCHER-M-02) |
| 3 | [Work enabled and compatibility](03-work-enabled-compatibility.md) | Fully functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration: best and worst](05-settings-calibration.md) | Partially functional (MULCHER-M-01) |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise served](10-enterprise-interaction.md) | Partially functional (MULCHER-M-03) |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Partially functional (MULCHER-M-02) |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (Critical 0 / High 0 / Medium 3 / Low 0), exact file/symbol fixes, paired positive/negative regressions.
- [verification.md](verification.md) — evidence classes, source inspected, probes and limits.

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only. The prompt's post-remediation notes were re-derived from current source and are **not** re-reported as open:

- **COMMON-06** (`recommendationId` absent from buy schema) — resolved: `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` admits `recommendationId`; `fallbackArgKeysFor` includes it.
- **COMMON-08** (lay-up silent Night no-op) — resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `INSUFFICIENT_FUNDS` / `MACHINE_BUSY` codes and posts one 8,500¢ ledger line (repairs debit / cash credit).
- **Invariants only at effect/tick boundaries** — resolved: `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` on every mutating post-invoke state (and `runTick` calls it each tick).
- **F-EQ-02** (odometer live only in realism) — resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase (line 671) in every ruleset.
- **MULCHER-CALIBRATION-KIND** — resolved: `mulcher` is in `CALIBRATION_KINDS` at a 365-day interval and `calibrationKindsForMachine` maps the mulcher to `['mulcher']`.
- **TERMINATE-COVER-LOOP / MULCH-BONUS** — resolved: `terminate_cover` is a real operation and mulch-before-till earns +2.5% via persisted `lastMulchYearIndex/lastMulchDay` in `crop-completion.ts`.
- **Prior MU-COLD-CAP** (no annual cold-exposure cap) — resolved since the prior report: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is now enforced by `applyMachineColdExposure` (`exposureCount >= cap` short-circuit); `coldExposureCount` resets each year.

Three prior items remain open/re-derived: MULCHER-M-01 (prior `MU-CAL-CONSUMER` / prompt MULCHER-M-01), MULCHER-M-02 (prior `MU-USED-NAV`), and a newly derived MULCHER-M-03.

All deliverables for this audit are contained in this folder.
