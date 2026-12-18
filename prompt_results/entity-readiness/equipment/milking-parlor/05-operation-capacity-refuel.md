# Stage 5 — Operation, capacity, buffers and scheduling

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| One collect charges one session's operator hours; a 40-cow herd at 2–3× consumes published time | `engine/machinery.ts#PARLOR_HOURS_PER_40_COWS = 2.5`, `#milkingSessionHours`, `#parlorMilkingHours`; `collectLivestock` lines 1320–1325 | source-verified | Pass |
| Six stalls cap a session | `collectLivestock` lines 1326–1339 | source-verified | Pass |
| A full bulk tank blocks milking; capacity is derived from unsold inventory + herd buckets in litres | `collectLivestock` lines 1559–1583; `dairy-operations.ts#bulkTankOccupancyLitres`, `#BULK_TANK_CAPACITY_L`, `#milkUnitsToLitres` | source-verified | Pass |
| Per-cow `dailyMilkKg`, `milkLbDay`, SCC and components are written to persisted cow state | `dairy-operations.ts#dailyMilkKg`, `#lactationCurveFraction`; `livestock-tick-helpers.ts#productUnitsPerHead` (lines 536–564); `collectLivestock` lines 1893–1924 | source-verified | Pass |
| `dairyTankTick` receives the milk/temperature truth | `livestock-tick.ts` lines 1532–1554; `dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#headWeightedTankTempC` | source-verified | Pass |
| Condition 60 vs 90 changes saleable milk | `productUnitsPerHead` multiplies by `machineWorkRateFactor(parlorCondition)` (0.867 at 60 vs 1.0 at 90) | source-verified arithmetic | Pass |
| Refuel is a parlor capacity input | Parlor has `fuel_capacity_l: null`, so `catalogFuelStamp` stamps no tank and `refuel` refuses it with `POWER_UNIT_REQUIRED`; parlor does not burn diesel | committed-artifact + source-verified | Not applicable (parlor is electric/fixed) |

## Complete trace

- **Tool/action/schema.** `manage_livestock action:'collect'` with `product:'milk'`, optional `animalIds`, `force`, `workerId`; `get_dairy_status`, `get_machinery_status`, `get_observation` as reads. No caller-supplied hours, stall count or cadence is read.
- **Registration/availability.** `livestockToolEntries` (collect) and `machineryToolEntries` (status); dairy domain + herd + delivered parlor + serviceable tank prerequisites (stages 1–2).
- **Handler/mutation.** Hours: `milkingHours = milkingSessionHours(herd.head)` (one session), `milkingWageHours = parlorMilkingHours(herd.head, herd.milkingsPerDay ?? 2)` charged once per herd-day via `milkingWagePaidOrdinal`. Worker `updateWorkerDay`/`recordOperatorHoursWorked`. Wear and breakdown (stage 6). Per-cow write: `perCowLb = stockUnits*4 / ids.size`, then `milkLbDay`, `scc`, `milkFatPct`, `milkProteinPct`, `saleBlocked: false`, `lastMilked*` on each milked cow. Inventory lot is created with a persisted grade/components/SCC and origin.
- **Scheduler/Night.** `scheduler/capacity.ts#capacityResourcesForState` reserves `parlorMilkingHours` per dairy herd with a live parlor (or robot) — the advertised hours are a real capacity charge, not a free instant action. Night: `advanceHerdForTick` computes `productUnits` from `dailyMilkKg(...) × missedMilkingFactor × (1-tankDumpShare) × mastitis/TMR/wildlife × machineWorkRateFactor(parlorCondition) / 4`; `dairyTankTick` updates temperature/dump share from cooler capacity.
- **Persisted state/invariants.** `HerdState.productUnits`, `tankTempC`, `bulkTankUsedL`, `milkingsToday`, `lastMilkingOrdinal`, `milkingParlorMachineId`, `milkingWagePaidOrdinal`; `MachineState.milkUsedL`, `parlorOperatorHoursToday` (written, not otherwise consumed — see MP-BUSY-DEAD); `AnimalState.milkLbDay`/`scc`/components.
- **Observation/alert.** Tank occupancy, `TANK_FULL` with `enablingTool: sell_product`, `get_dairy_status` cooler/tank/dump, `Observation.parlourCrew`.
- **Ledger/NAV.** Collect posts inventory debit / livestock_sales credit at `milkCollectValueCents`; sale later prices components/SCC through `milkOutletBlock`; parlor resale in NAV via `scoring.ts:780`.
- **Repeat/economical.** Second collect same day increments `milkingsToday` and is charged one session's hours; missed sessions reduce Night yield via `missedMilkingFactor`; full tank or warm tank refuse without minting. No runtime year executed; no economic claim.

**Interpretation note (not a finding):** `PARLOR_HOURS_PER_40_COWS = 2.5` is documented in `machinery.ts:385` as hours *per milking session* per 40 cows, so a 2× day for 40 cows consumes 5 h. The prompt's "2–3 h/day" phrasing is read against the source's own published per-session basis; the per-session charge is applied consistently in collect and capacity.

Back to [pack index](README.md).
