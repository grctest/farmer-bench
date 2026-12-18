# Stage 9 — Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence: source-verified. No runtime probe.

`lay_up_machine` is a provider-visible tool that charges 8,500¢ once, stamps `laidUp`/`layUpYearIndex`/`layUpThroughYearIndex`, and returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`INSUFFICIENT_FUNDS`/`MACHINE_BUSY`/`ALREADY_LAID_UP` codes. A laid-up spreader cannot be hitched (`machineLaidUpForYear` gate). `machineColdExposureLossPct` caps a single night at 8% and decays with each exposure; an annual 6-night cap now bounds the total (prior LM-COLD-CAP resolved). `coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty on the tractor; the tractor-drawn spreader uses the shared 0.25 water-freeze risk. Un-lay-up is a real non-destructive transition.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/machinery-logistics.ts#layUpToolEntry` (1517), `#draw_machine_from_layup` (1885) | source-verified | Closed schemas; explicit non-destructive codes; dry-run preview. |
| Reachable | Pass | `coveredShedForLayUp`, `SHED_SQ_FT_PER_IMPLEMENT`, cash/busy gates | source-verified | Requires a working covered shed and 8,500¢; no covered storage is a named refusal. |
| Executed | Pass | `machinery-system.ts#applyMachineLayUp` (2442), `#applyMachineColdExposure` (2572) on Night | source-verified | Lay-up requested flags resolved at Night; exposure charge once per machine/day. |
| Effective | Pass | `machineColdExposureLossPct`, `withRecomputedResale`, `machineLaidUpForYear` | source-verified | Condition/resale drop on exposure; laid-up unit protected and unusable. |
| Observable/recoverable | Pass | `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP`, `MACHINE_UNLAID_UP`, `FUEL_GELLING_RISK` notices | source-verified | `observe-alerts.ts` enabling tools `lay_up_machine`/`unlay_machine`/`refuel`. |
| Settled/durable | Pass | One 8,500¢ `repairs`/`cash` posting at tool call; Night must not re-post | source-verified | `layUpRequested: false` after tool post; `layUpThroughYearIndex` survives rollover. |
| Repeatable/economical | Pass (technical) | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` | source-verified | Bounded; economics not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `lay_up_machine` (machinery, `lay_up_machine`, `M/A/E`, order 72.8) declares `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; `draw_machine_from_layup` (order 72.86) declares `machineId`/`machine_id`.
- **Registration and availability.** `layUpToolEntry` and the draw tool are exported by `machinery-logistics.ts` and spread into the machinery group; both provider-visible (COMMON-08 resolved); enabling-tool map uses registered name `unlay_machine` alias.
- **Handler.** `lay_up_machine.invoke`: machine lookup, already-laid-up guard (1552–1561), covered shed / failed shed / capacity checks (1562–1597), catalog id check, cash gate, busy-order gate, dry-run preview (1629–1641), one `postLedgerEntry` of 8,500¢ (1642–1658), machine stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpRequested: false` (1659–1680), `finance.cashCents` recomputed and notice appended. `draw_machine_from_layup.invoke` strips the lay-up stamps, posts no cost and returns unchanged condition/resale (1901–1963).
- **Engine mutation.** `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609), `#machineColdExposureLossPct` (1615–1632) = `min(8, severity × (4 + risk×16))` with `severity = clamp((2 − T°C)/10)`, `#coldStartFailureRisk` (1589–1595), `#sprayerWaterFreezeRisk` (1604–1606), `#machineColdExposureComparator` (1660–1698), `#machineLaidUpForYear` (733–738). `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500` (2356), `#MACHINE_LAY_UP_NOTICE` (2359).
- **Scheduler/Night caller.** `applyMachineLayUp` runs every Night (machinery-system.ts 677) resolving `layUpRequested`; `applyMachineColdExposure` runs every Night (678, 2572–2677), clears stale risk outside freeze season, skips laid-up/out-of-service machines, enforces one charge per day and the 6-night annual cap (2643), applies `withRecomputedResale` and emits `NOTICE-COLD-EXPOSURE-*`.
- **Persisted state and invariants.** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpRequested`, `sprayerLayUp`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`, `resaleValueCents`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` publishes `laidUp`, `layUpYearIndex`, `coldExposureApplicable`, `setupHint`, `coldStartRiskPct`; `machineColdExposureComparator` is published with `settlementInput: false` and `enablingTool: 'lay_up_machine'`; notice codes mapped in `observe-alerts.ts` 4424–4427.
- **Ledger/NAV settlement.** 8,500¢ posted exactly once at tool call; exposure loss is condition/resale-only (no cash); un-lay-up charges zero.
- **Exact source symbols.** `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `#draw_machine_from_layup`; `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`; `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`, `#machineColdExposureComparator`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#coldStartFailureRisk`.
- **Evidence class.** source-verified.

## Findings / resolved

- No open finding in this stage. LM-COLD-CAP and COMMON-08 are resolved — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
