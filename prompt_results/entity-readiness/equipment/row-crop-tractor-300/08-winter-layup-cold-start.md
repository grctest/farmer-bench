# Stage 8: Winter lay-up and cold start

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe. (Upgraded from the prior "Partially functional" because the annual cold-exposure cap is now enforced.)

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` (`machinery-logistics.ts#layUpToolEntry`, order 72.8) provider-visible with explicit non-destructive codes; `refuel` handles winter grade. |
| Reachable | PASS | Opening `machine_shed` (3000 sq ft, condition 70) provides covered storage; codes `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` name the gate. |
| Executed | PASS | Tool posts 8,500¢ and stamps cover; Night `applyMachineLayUp` and `applyMachineColdExposure` run in `createMachinerySystem`. |
| Effective | PASS | Cold start risk 0.25 and condition loss up to 8%/night persist via `withRecomputedResale`; capped per machine-year. |
| Observable and recoverable | PASS | `COLD_START_UPSET` alert → `lay_up_machine`/`refuel`; `coldStartRiskPct`, `coldExposureCount`, `layUpYearIndex` in status. |
| Settled and durable | PASS | One ledger line at lay-up; `layUpThroughYearIndex` protects across spring. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Lay-up tool.** `lay_up_machine` requires an owned machine and a covered, intact shed with free floor space (`coveredShedForLayUp`); returns `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY` (`machinery-logistics.ts:1539–1641`). On success it posts one `repairs` debit / `cash` credit of `MACHINE_LAY_UP_COST_CENTS` 8,500, stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = yearIndex+1`, `layUpDay`, and clears `layUpRequested`.
- **Night lay-up.** `createMachinerySystem` calls `applyMachineLayUp` at Night (`machinery-system.ts:676–678`, 2442–2565); `coveredShedForNightLayUp` requires `machine_shed` with `condition > STRUCTURE_FAILED_CONDITION_PCT` and free `SHED_SQ_FT_PER_IMPLEMENT`; a laid-up, serviceable, idle machine is stored once per year with the same 8,500¢ posting.
- **Cold start.** `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` = 0 unless freezing, then 0 for winter diesel and 0.25 for summer diesel (`machinery.ts:1585–1595`). The Night pass stamps `coldStartRiskPct` on worked machines and feeds it into `machineBreakdownProbability` as `coldRisk` (capped 0.6).
- **Cold exposure.** `machineColdExposureLossPct(temperatureC, coldStartRisk)` = `min(8, severity × (4 + risk × 16))` percent, severity from `(2 − temp)/10` clamped `[0,1]` (`machinery.ts:1615–1632`). `applyMachineColdExposure` (Night only) skips laid-up/out-of-service machines, charges once per machine-day, applies decay `max(0.1, 1/(1 + exposureCount×0.25))`, **enforces `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`** (`machinery-system.ts:2643`), and writes condition/resale through `withRecomputedResale`. A laid-up machine takes zero loss.
- **Cold-wear.** Work in freezing conditions uses `wearFactor = COLD_WEAR_MULTIPLIER` 4 vs warm 0.5 (`machinery-system.ts:439`) — source-verified.
- **Symbols.** `machinery.ts#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#isFreezingSeason`; `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`, `#COLD_WEAR_MULTIPLIER` use; `machinery-logistics.ts#layUpToolEntry`; `observe-alerts.ts` cold-start/cold-exposure alerts.

## Entity-specific checks

- Lay-up costs exactly 8,500¢ and is invoked at Night; `lay_up_machine` is provider-visible with explicit non-destructive codes (COMMON-08 resolved).
- Summer diesel in a freeze carries 0.25 cold-start risk; loss consumes persisted condition, not just a notice.
- Up to 8% loss per night but now **capped at 6 charged nights per machine-year** (RT3-COLD-CAP resolved); decay still applies.
- Tractor with 500 L tank is in the fuel regime, so cold start/exposure and lay-up protection both apply.

## Resolved since prior audit

`RT3-COLD-CAP` / prompt-note `RT3-03` is resolved by `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` at `machinery-system.ts:2643`. See `findings-and-fixes.md#Resolved-since-prior-audit`.

## Findings

- No open stage-specific finding.

Back to the [pack index](README.md).
