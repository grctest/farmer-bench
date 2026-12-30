# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` trees for
`prompts/scenario-prompts/04-solo-diy-farmer.md`. No runtime probe, `bun test`, full check
chain or live model provider was run. All evidence below is `source-verified` unless marked
`committed-artifact`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/clock.ts#PHASE_WINDOWS` | yes | yes | yes | 24 |
| `src/farmbench/runner/phase-controller.ts#parseSleepRequest` | yes | yes | yes | 3 |
| `src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS` | yes | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/clock.ts#clockToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` | yes | yes | yes | 6 |
| `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` | yes | yes | yes | 9 |
| `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` | yes | yes | yes | 24 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` | yes | yes | yes | 14 |
| `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` | yes | yes | yes | 4 |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes | yes | 15 |
| `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` | yes | yes | yes | 6 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | yes | yes | yes | 4 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/runner/scripted.ts#runScriptedFarmYears` | yes | yes | yes | 16 |
| `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | yes | yes | yes | 42 |

## Additional current-source anchors used in this audit

| Anchor | Note | Class |
|---|---|---|
| `src/farmbench/engine/labor.ts#HOURS_PER_ORDER_PHASE_TICK` | `= 2`; used by labor-system owner-hours attribution | source-verified |
| `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` | per-tick `workedHoursToday` accumulation; Night reset | source-verified |
| `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | `OWNER_HOURS_EXCEEDED` binding gate (line ~350) | source-verified |
| `src/farmbench/engine/observe-views.ts#buildObservationTail` | paused-order alert text (crew-oriented for owner exhaustion) | source-verified |
| `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | per-phase crew-hour budget (window hours) | source-verified |
| `src/farmbench/engine/markets.ts#sellSpotLot` | inventory/cash/ledger settlement | source-verified |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | spot sale handler/gates | source-verified |
| `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` | `settle_elevator` | source-verified |
| `src/farmbench/engine/input-market.ts#placeInputOrder` | `order_input` engine mutation | source-verified |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | `buy_machine` (hard-coded 16 h gate, line ~1090) | source-verified |
| `src/farmbench/engine/labour-management.ts#crewStrategyHint` | solo-viable honest hint | source-verified |

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/runner-internals.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/error-model.md#Validation boundaries` | yes |
| `lat.md/validity.md#Publication gates` | yes |

## Source-arithmetic checks (no runtime claim)

- `ownerHoursForState` (`capacity.ts:562`) clamps `workedHoursToday` to 24 and reports
  `ownerHoursBudget: 10`, `ownerHoursCap: 12`, `ownerOvertimeHours: max(0, used − 12)`.
- `ownerHoursAfterBinding` (`capacity.ts:583`) projects `used + 2 × (ownerHeldOrders + 1)`; the
  binding gate in `registry-work-order-activation.ts` refuses `projected > 12`, so up to six
  owner orders can be bound at `used = 0`.
- `phaseCapacity` (`capacity.ts:470`) for a solo owner computes `crewHours = windowHours`
  (morning 6, afternoon 5, evening 4); `runScheduler` can apply up to that budget per tick
  while `labor-system.ts` books only 2 h/active-order/tick → ~15 h actual vs 6 h booked per day.
- `OWNER_OPERATOR_BANDS.maxHoursPerDay` (`labor.ts:541`) = 12 from catalog; five tool families
  compare against a hard-coded 16.
- `docs/reference/scripted-year-baseline.json` committed artifact: seeds 1/2/3 terminal NAV
  12,064,668 / 7,602,436 / 18,512,657 vs opening 35,110,638, all `harvestedCropLots: 0`.

## Explicit non-claims

- No fixed-seed dispatcher probe was executed, so no stage is claimed **runtime-probed**.
- No claim is made that today's source reproduces the committed baseline hashes or numbers.
- No claim is made that a solo no-hire 365-day year is profitable; the only committed evidence
  is unprofitable and, on the same artifact, shows zero harvested crop lots.
- No files in `src/`, tests, catalogs, config or `lat.md/` were modified by this audit.

