# Stages 7–9: repair/parts, winter/storm, interaction with crops/livestock

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 7 repair | Stage 8 winter/storm | Stage 9 interaction |
|---|---|---|---|
| Public tool/action | `repair_structure` | `protect_assets` (`infrastructure.ts:862`); repair | `refuel`; watering tools |
| Registration & availability | `machinery-repair.ts:410`, slice `:558` | `infrastructure.ts:27`, `:862` | `water-operations.ts:247` |
| Handler | `repair_structure` invoke `:416` | `protectAssetsFromFlood` | `waterSystemStatus`; herd tick |
| Engine mutation | condition write `:512-519` | protection stamp `infrastructure-assets.ts:1594-1603` | supply computation `:285-296` |
| Scheduler/Night | `structuresWearNight`; flood exposure night | `applyFloodAssetExposure` clears stamp | `livestock-tick.ts:409` |
| Persisted state | `condition`, `constructReady` | `floodProtectedThroughDay` | herd water reserve |
| Observation/alert | `STRUCTURE_AT_FULL_CONDITION`, `PRECONDITION_FAILED` | storm notice | `livestock-tick.ts:438` |
| Ledger/NAV | repairs debit, cash credit (`:520-537`) | protection price | no mint |
| Exact symbol | `repairStructureToolEntries` `machinery-repair.ts:558` | `protectAssetsFromFlood` `infrastructure-assets.ts:1569` | `waterSystemStatus` `water-operations.ts:247` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 7 — Repair and parts

`repair_structure` is provider-visible and accepts any structure id, including
`fuel_tank` and `water_system` (`machinery-repair.ts:420-425`). It restores
condition at a resale-basis cost, posts one repairs/cash ledger pair
(`:520-537`) and clears `constructReady` (`:514`), so a second claim cannot
re-mint condition from the same construct order.

**Low finding FTW-01 (corrected from Medium):** the handler refuses with
`PRECONDITION_FAILED` unless there is a *completed loader construct work order*
bound to that structure (`machinery-repair.ts:430-469`). Yet the water-failure
notice tells the agent "water_system failed; use repair_structure"
(`livestock-tick.ts:438`). The advertised recovery tool therefore cannot run
until the agent first starts and activates a `construct` work order with a
loader. The prerequisite is real but the alert does not disclose it.
Enhancement note: the livestock water tool's `repair` action repairs the water
system directly to condition 100 without a construct order
(`registry-livestock.ts:2311-2362`), so the notice is imprecise rather than a
dead end; severity corrected Medium -> Low.

## Stage 8 — Winter, cold and storm

- `waterFreezeFraction` rises from persisted cold and is disabled by a heated
  trough (`livestock-reserves.ts:102`; `water-operations.ts:260-267`).
- Heated-trough and rotation/clear-day paths feed `heaterEffective`
  (`water-operations.ts:260-263`).
- `protectAssetsFromFlood` marks structures flood-safe for a bounded window
  (`infrastructure-assets.ts:1569-1603`); the infrastructure tool exposes it
  (`infrastructure.ts:862`).
- Storm damage lowers condition and resale and is observable through the
  storm notice and `get_structure_status`.

## Stage 9 — Interaction with crops, livestock and storage

- Machines draw from their persisted tank (`machinery-system.ts:423-429`); a
  dry unit pauses the order rather than completing work.
- Livestock read `waterSystemStatus` in `livestock-tick.ts:409` and receive a
  specific "unavailable" message when the system fails (`:438`).
- Delivered grain hauling burns diesel through the same machine path; there is
  no second fuel authority.
- No path was found that both burns and resells the same litre: yard draw
  decrements lots through `consumeDiesel` (`machinery-logistics.ts:1321`).

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 7 Repair | Mostly functional | repair works once; the notice is imprecise (FTW-01, Low) and the water tool has a direct repair action |
| 8 Winter/storm | Fully functional | freeze, heater, flood protection and storm damage are live |
| 9 Interaction | Fully functional | dry tank and failed water are consequential with specific messages |
