# Stages 5-8: operation/capacity, wear, repair, winter/storm

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 Lay-up | `lay_up_machine` | machinery-logistics (`machinery-logistics.ts:1394`) | invoke (1410-1540) | stamps `laidUp`, `layUpStructureId` | n/a | machine fields | `NO_COVERED_STORAGE`, `SHED_FAILED` | 8500c prep | `coveredShedForLayUp` (1362), `SHED_SQ_FT_PER_IMPLEMENT` | source-verified |
| 5 Draw out | `draw_out_machine` / `bring_machine_into_service` | machinery-logistics (1634,1764) | invoke | clears `laidUp` | n/a | machine fields | refusal if not laid up | prep price | `machinery-logistics.ts` (1657-1800) | source-verified |
| 6 Wear | `applyMachineWear` | Night | machinery Night | condition loss for in-use | Night pass | machine condition | n/a | NAV | `machinery.ts#applyMachineWear` | source-verified (presence) |
| 6 Lay-up cover | Night | every ruleset | `layUpCoverActive` (2370-2401) | rechecks shed | Night | shed id or null | n/a | n/a | `machinery-system.ts` (2355-2401) | source-verified |
| 8 Storm machines | event damage | event driver | `applyMachineStormDamage` (1373) | condition -damage for non-laid-up | event | `stormDamagePct` | `MACHINE_STORM_DAMAGE` | NAV | `infrastructure-assets.ts` (1373-1428) | source-verified |

## Trace notes

**Stage 5 - operation and capacity (functional).** `lay_up_machine` requires a covered
machine shed with at least one implement footprint free
(`machinery-logistics.ts:1362-1390,1460-1475`), posts an 8500c storage-prep charge and
stamps `laidUp` plus the shed reference (`machinery-logistics.ts:1533`). Drawing the machine
back out clears the stamps without a second charge (`machinery-logistics.ts:1764-1800`).
Refusals are explicit (`NO_COVERED_STORAGE`, `SHED_FAILED`).

**Stage 6 - wear and breakdown (partial).** In-use machines wear at Night via
`applyMachineWear`; laid-up machines are skipped (`machinery-system.ts:1647`). The cover
check re-verifies the shed each Night (`layUpCoverActive`, `machinery-system.ts:2370-2401`),
so a machine loses cover when the shed is gone. Breakdown hazard and grounding are separate
machinery systems (not traced here).

**Stage 8 - winter and storm (partial).** Storms damage uncovered machines
(`applyMachineStormDamage`, `infrastructure-assets.ts:1373-1428`) but **spare any machine
with `laidUp === true`** (`infrastructure-assets.ts:1393`) without rechecking whether the
shed still stands - a laid-up machine survives even a destroyed shed. Covered winter lay-up
otherwise reduces loss (see `observe.ts:3146-3155` advisory comparator).
