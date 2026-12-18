# Stage 9 — Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence: source-verified.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| `applyMachineLayUp` charges 8,500¢ and changes state so the set cannot be hitched without activation | `machinery-system.ts#applyMachineLayUp` (2442–2565) charges `MACHINE_LAY_UP_COST_CENTS = 8,500` via balanced posting, stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`; `registry-work-order-activation.ts:1331–1341` refuses `MACHINE_LAID_UP` with `enablingTool:'unlay_machine'` | source-verified |
| Explicit provider tool with non-destructive codes | `machinery-logistics.ts#lay_up_machine` (1520–1745): `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `DRY_RUN/PREVIEW_ONLY`, single 8,500¢ ledger line — resolves COMMON-08 | source-verified |
| Cold exposure capped at 8%/night, decaying, with annual cap | `machinery.ts#machineColdExposureLossPct` = `min(8, severity×(4+risk×16))`; `machinery-system.ts#applyMachineColdExposure` multiplies `max(0.1, 1/(1+0.25n))`, increments `coldExposureCount`, and refuses charge once `n >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` — resolves prior BT9-COLD-CAP | source-verified |
| Cold start 0.25 summer-diesel penalty | `COLD_START_UPSET_PCT = 0.25`, `coldStartFailureRisk(winterDiesel, freezing)` returns 0 / 0.25; surfaced in `get_machinery_status#coldStartRiskPct` and Night risk | source-verified |
| Cold wear ×4 | `COLD_WEAR_MULTIPLIER = 4` applied in Night wear factor when freezing (see stage 7) | source-verified |
| Un-lay-up and cold-start retry are real non-destructive transitions | `machinery-logistics.ts#unLayUpToolEntry` (`unlay_machine`, priced reversal clearing `laidUp` stamps) and `#drawMachineFromLayupToolEntry`; a laid-up machine is refused for work but can be unlaid | source-verified |

## Complete loop trace

Exposed: `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`, `refuel_machine` registered and provider-visible. ✅ Reachable: lay-up requires an intact, non-full covered shed (`coveredShedForLayUp`), cash, and an idle machine; each failure has a specific code. ✅ Executed: tool posts one ledger line and stamps; Night pass also auto-lays-up in freezing season when cover exists, charging exactly once (tool-stamped year prevents a second Night charge). ✅ Effective: laid-up machine is barred from binding; cold-soak condition loss avoided; cold-start risk observable. ✅ Observable: `laidUp`, `layUpDay`, `coldStartRiskPct`, `coldExposureApplicable`, setup hint, `MACHINE_COLD_EXPOSURE` notices. ✅ Settled/durable: balanced posting, year through-stamp, invariant checks. ✅ Repeatable: annual cap bounds exposure; unlay/draw allow a new season. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `machinery.ts#coldStartFailureRisk/#COLD_START_UPSET_PCT/#machineColdExposureLossPct/#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | cold authority + cap | source-verified |
| `machinery-system.ts#applyMachineLayUp/#applyMachineColdExposure` | live Night lay-up/charge/cap | source-verified |
| `machinery-logistics.ts#lay_up_machine/#unLayUpToolEntry/#drawMachineFromLayupToolEntry` | explicit tool, codes, reversal | source-verified |
| `registry-work-order-activation.ts:1331–1341` | laid-up machine cannot be hitched | source-verified |
| `MACHINE_LAY_UP_COST_CENTS = 8,500` | price | source-verified |

## Findings

None. All prompt-named cold helpers now have live callers; prior cold-cap and lay-up-tool gaps are resolved and not re-reported.
