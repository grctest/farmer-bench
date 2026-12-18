# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional**

The enumerated failure modes have specific, non-destructive rejection codes and actionable enabling tools, and no path turns a failed mix into milk, cash or inventory. One low-severity gap: the short-component `INSUFFICIENT_INVENTORY` names no enabling tool.

## Failure matrix

| Failure | Code | Destructive? | Next enabling tool | Source |
|---|---|---|---|---|
| Missing component / short lot | `INSUFFICIENT_INVENTORY` (`missing[]` or `lotId`/`component`) | No — no lot created, no fuel/wear posted | *(none named — TMR-SHORT-COMPONENT-HINT)* | `tools/registry/inputs.ts` lines 676–715 |
| Out-of-bound composition / grain share | `VALIDATION_ERROR` | No | reason in data | `inputs.ts` lines 733–760 |
| No capable wagon | `NO_CAPABLE_EQUIPMENT` + repair/service/buy hint | No | `repair_machine` / `schedule_maintenance` / `buy_machine` | `inputs.ts` lines 792–817 |
| Not delivered / laid up / service overdue / lease expired | `MACHINE_NOT_DELIVERED`, `NO_CAPABLE_EQUIPMENT` | No | `get_machinery_status`, `schedule_maintenance`, `buy_machine` | `inputs.ts` lines 830–888 |
| Frozen/soaked feed or bad pad (not forced) | `FEED_FROZEN`, `FEED_SOAKED`, `PAD_UNTRAFFICABLE` | No | `mix_tmr` (retry with `trafficOverride` or correct conditions) | `inputs.ts` lines 926–946 |
| Empty fuel / reserve | `FUEL_RESERVE_LOW` | No — no fuel charged, no ration | `refuel` (but see TMR-TANK-FUEL — the enabling tool refuses the wagon) | `inputs.ts` lines 980–992 |
| Calibration overdue | `OK` with `calibrationDebitPct` + `CALIBRATION_STATUS` notice | No (priced consequence) | `calibrate_equipment` via `calibrate` | `inputs.ts` lines 1044–1058 |
| Breakdown / repair pending | `NO_CAPABLE_EQUIPMENT` / `REPAIR_ALREADY_PENDING` | No | `repair_machine` | `inputs.ts` 841–855; `machinery-repair.ts` 128–137 |
| Cold-start refusal (work orders) | `COLD_START_REFUSED` / `FUEL_EMPTY` | No | `refuel` | `machine-capability.ts` 270–304 |
| Rejected repair (skill, parts, cash, pending) | `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING` | No cash/condition change | `manage_workforce`, `borrow_operating_line` | `machinery-repair.ts` 128–350 |
| Failed auction / reserve | `not_sold` + one 7,500¢ relist fee | No partial sale | `relist_machine_auction` | `machinery-auction.ts` 235–285 |
| Invariant violation | `VALIDATION_ERROR` `INVARIANT_VIOLATION` | Post-invoke state rejected | specific rejection | `runner/dispatcher.ts` 1618–1635 |

## Complete trace notes

- **Retry rebinds without double charge:** `mix_tmr` is idempotent per successful call (it creates a new lot id from `ledger.postings.length`), and rejected calls return the original `state` object. Repair uses `repairLedgerOnceKey`; auction uses status guards and `relistCostCents` stamping.
- **No failed mix → milk/cash/inventory:** all refusals return the input `state` unchanged; the `tmr-ration` lot and herd `fedTMRUntil` stamp are only written on `OK`; the fuel/wear ledger is only posted on `OK`.
- **Observation:** `buildObservation` (tmrMixing, enabling hints), `get_machinery_status`, repair quotes and auction readouts disclose prerequisites; alerts name enabling tools.

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Every enumerated rejection is specific and non-destructive | source-verified | Pass |
| Retry does not double charge | source-verified | Pass |
| No failed mix becomes milk/cash/inventory | source-verified | Pass |
| Short-component rejection names an enabling tool | source-verified | **Fail** — TMR-SHORT-COMPONENT-HINT (Low) |
| Empty-fuel enabling tool actually works for the wagon | source-verified | **Fail** — TMR-TANK-FUEL (High) |

## Stage findings

- **TMR-SHORT-COMPONENT-HINT (Low, Open)** — component-short `INSUFFICIENT_INVENTORY` lacks `enablingTool`.
- **TMR-TANK-FUEL (High, Open)** — the `FUEL_RESERVE_LOW` path names `refuel`, but `refuel` refuses the tankless wagon; the disclosed recovery is not actually executable.

Back to [README index](README.md).
