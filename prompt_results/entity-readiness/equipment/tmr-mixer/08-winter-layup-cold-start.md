# 08 — Winter lay-up and cold start

## Scope

Verify `lay_up_machine` (8,500 c), persisted off-season state across the year boundary, the Night auto lay-up, cold-exposure loss (max 8% per night, 6 nights/year), cold-start risk (0.25 on summer diesel in a freeze), recovery from a failed cold start, and frozen feed.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted | Evidence |
|---|---|---|---|---|
| Lay-up tool | `lay_up_machine` (`layUpToolEntry`, `machinery-logistics.ts:1527`, order 72.8) | Requires a `machine_shed` with free capacity and service; rejects `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `MACHINE_BUSY` / `INSUFFICIENT_FUNDS`; dry-run preview | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay` | source-verified |
| Lay-up charge | handler | Exactly one `repairs` debit / `cash` credit of `MACHINE_LAY_UP_COST_CENTS` 8,500 | ledger | source-verified |
| Night auto lay-up | `applyMachineLayUp` (`machinery-system.ts:2599`) | In freezing season, idle machines get the same stamp for 8,500 c when a shed has room; no shed → `NO_COVERED_SHED` notice | same fields | source-verified |
| Cold exposure | `applyMachineColdExposure`, `machineColdExposureLossPct` (`machinery.ts:1690`) | Max 8% per night; annual night cap 6; skipped when laid up under an intact shed | `coldExposureCount`, `lastColdExposure*`, condition | source-verified |
| Lay-up blocks mixing | `machineLaidUpForYear` (`machinery.ts:778`) | `mix_tmr` refuses a laid-up wagon in the same year (`NO_CAPABLE_EQUIPMENT`) | — | source-verified |
| Unlay / draw | `unlay_machine` (72.85), `draw_machine_from_layup` (72.86) | Unlay charges 8,500 c and clears stamps; draw is free and clears stamps | — | source-verified |
| Cold-start risk value | `coldStartFailureRisk` 0.25 (`machinery.ts:1664`), `COLD_START_UPSET_PCT` 0.25 | Publishes a % in `get_machinery_status.coldStartRiskPct` and alerts at ≥25%; also scales cold-exposure loss | `coldStartRiskPct` | source-verified |
| Cold-start **failure event** | none | No roll consumes the 0.25 chance; no failure state, no recovery action | — | source-verified |
| Frozen feed | `mix_tmr` `silageFrozen`/`haySoaked` | Caller-declared only; omit → gate skipped (TMR-F02) | `tmrMix.frozenSilage` / `soakedHay` | source-verified |
| Year boundary | `layUpThroughYearIndex = year + 1` vs `machineLaidUpForYear` (same year only) | `layUpProtectionActive` still protects against cold exposure in year+1, but `mix_tmr` is admitted again on day 1 | — | source-verified |

## Trace

`lay_up_machine` → ledger 8,500 c → stamps → Night `applyMachineLayUp` for remaining freezing-season idle units → `applyMachineColdExposure` skips covered machines; an uncovered, in-regime wagon loses up to 8% condition on a freezing night (capped at 6 nights/year) and `coldStartRiskPct` is stamped.

The cold-start risk is **advisory**: `coldStartRiskPct` feeds status and the ≥25% alert, and it raises cold-exposure severity, but no engine path rolls the 25% failure. There is therefore no failed-start state to recover from.

## Gate verdicts

- **Exposed:** pass — lay-up/unlay/draw are provider-visible tools.
- **Reachable:** pass — needs a serviceable `machine_shed`; owner can build one.
- **Executed:** pass — ledger and stamps are real.
- **Effective:** pass for lay-up/cold exposure; **fail** for cold-start failure (no event).
- **Observable:** pass — `get_machinery_status` exposes laid-up year, temperature basis, coldStartRiskPct, cold exposure counts; alerts name `lay_up_machine` / `unlay_machine`.
- **Settled:** pass — single 8,500 c post once per year.
- **Repeatable:** pass — year roll clears lay-up and cold exposure window.

## Findings

- TMR-F04 (Medium): cold-start failure is advisory-only; no 0.25 failure roll and no recovery action.
- TMR-F02 (High): frozen feed is only rejected when the caller declares it.
- TMR-F16 (Low): year-boundary inconsistency between `layUpThroughYearIndex` protection and the same-year-only `mix_tmr` gate.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional**.
