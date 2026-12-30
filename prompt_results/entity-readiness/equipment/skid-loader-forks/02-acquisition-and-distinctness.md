# Stage 2 — Acquisition and distinctness

Question: can an agent buy (new or used), lease, and resell
`skid_loader_forks` at the published prices, with a used mint of 58/2,000 h,
without acquiring it as a free label on the base loader?

## Verdict gate

**Fully functional** (source-verified). No runtime probe.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Exposed — buy | `buy_machine` (domain `machinery`, phase `M/A/E`) reads `equipmentId`, `used`, `financed`, `optionIds`; `used` is admitted by the provider schema | `src/farmbench/tools/registry/machinery.ts` (`name: 'buy_machine'`) | source-verified |
| Exposed — lease | `lease_machine` (domain `machinery`, phase `M/A/E`) reads `equipmentId`, `optionIds` | `src/farmbench/tools/registry/machinery.ts` (`name: 'lease_machine'`) | source-verified |
| Registration / availability | Both are in `machineryToolEntries`; `providerVisibleTools` admits them; `availableToolsForState` applies no `available`/`prerequisite` filter; phase is `M/A/E` | `registry.ts#providerVisibleTools`, `#availableToolsForState`; `registry-types.ts#isToolAvailableInPhase` | source-verified |
| New price | `purchase_price_cents: 165000` → `buy_machine` `costCents = equipment.purchase_price_cents` | `equipment.json`; `machinery.ts#buy_machine` | source-verified |
| Used price / mint | `used_price_cents: 82500`; used sets `condition: USED_MACHINE_CONDITION` (58), `engineHours: USED_MACHINE_ENGINE_HOURS` (2000), `lastServiceEngineHours: 2000`, `fullConditionValueCents: purchase_price_cents`, `resaleValueCents` from `realisticResaleValueCents` | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS`; `machinery.ts#buy_machine` | source-verified |
| Lease price | `lease_cents_per_month: 4400`; `leaseMachineCostCents(baseMonthly + optionShare, 1)` → month 1 posts; months 2–12 scheduled at 30-day intervals; `MACHINE_LEASE_MONTHS = 12`; expiry stored on machine | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`; `machinery.ts#lease_machine`; `machinery.ts#MACHINE_LEASE_MONTHS` | source-verified |
| Tier gate | `machineTierAllowedFor` returns true for T1 without certification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified |
| Lead time | `lead_time_days: 0` → `leadTimeDays = 0`, `availableOrdinal` is today; no `LEAD_TIME_EXCEEDS_HORIZON` refusal | `machinery.ts#equipmentLeadTimeDays`; `buy_machine` | source-verified |
| Owner time | `EQUIPMENT_ACQUISITION_OWNER_HOURS.buy/lease = 0.25`; daily owner cap 16 h | `equipment-acquisition.ts#EQUIPMENT_ACQUISITION_OWNER_HOURS` | source-verified |
| Cash gate | `costCents > fundedState.finance.cashCents` → `INSUFFICIENT_CASH` with `enablingTool: borrow_operating_line` | `machinery.ts#buy_machine` | source-verified |
| Ledger post | Purchase posts `equipment` debit / `cash` credit once; `buyMachine` called with `cashAlreadyPosted: true` so cash is not debited twice | `machinery.ts#buy_machine`; `equipment-acquisition.ts#buyMachine` | source-verified |
| Idempotency | Same-day identical order finds the `equipment_order:<key>:` replay marker and returns `idempotentReplay: true` without a second machine or second post | `machinery.ts#buy_machine` (`orderKey`, `replayMarker`) | source-verified |
| Duplicate prevention | `duplicateEquipmentAcquisition` refuses a second owned row of the same `equipmentId` (`DUPLICATE_EQUIPMENT`, enabling `sell_machine`) | `machinery.ts#duplicateEquipmentAcquisition` | source-verified |
| Caller-proof identity | Caller-supplied `machineId` is ignored (echoed in `ignoredArgs`); id comes from `nextMachineId(state)`; machine id uniqueness invariant covers machines | `machinery.ts#buy_machine`; `core/ids.ts#nextMachineId`; `invariants.ts#assertUniqueIds` | source-verified |
| Distinctness — no free label | Acquisition only creates the catalog row named by `equipmentId`; there is no argument that stamps an attachment or changes the base loader's capabilities. Attachment binding requires a separately owned machine resolved by `resolveFleetBinding` (stage 3). | `machinery.ts#buy_machine`; `machinery-configure.ts#resolveFleetBinding` | source-verified |
| Catalog membership | `buy_machine` looks up `context.catalog.equipment.machines.find(id === equipmentId)`; unknown id → `UNKNOWN_EQUIPMENT` (or `CATALOG_UNAVAILABLE` when catalog absent) | `machinery.ts#buy_machine` | source-verified |
| Persistence | Machine appended to `state.machinery.machines` inside `buyMachine`; survives ticks | `equipment-acquisition.ts#buyMachine` | source-verified |

## Complete trace (buy new, e.g.)

- **Public tool**: `buy_machine` (`action: buy`, `phase: M/A/E`), args
  `{ equipmentId: 'skid_loader_forks', used: false }` (or `true`).
- **Registration**: `machineryToolEntries`; provider-visible and admitted in
  M/A/E by phase.
- **Handler**: `machinery.ts#buy_machine` — validates catalog row, tier, options,
  lead, horizon, cash; builds `MachineState`; posts ledger via `applyEffects`;
  calls `buyMachine(..., { cashAlreadyPosted: true })`; stamps the purchase
  basis via `recordPurchaseBasis` into `state.programsState.funds` (keyed by
  `taxBasisKey(machineId)`).
- **Engine mutation**: appends machine; decrements cash through the ledger.
- **Scheduler/Night caller**: none required for acquisition; delivered
  immediately (`lead_time_days: 0`).
- **Persisted state / invariants**: new `machineId` unique; `machineId` and
  `equipmentId` persisted; `fullConditionValueCents` stamped.
- **Observation / alert**: `get_machinery_status` lists the new machine and
  catalog row; NAV machinery bucket increases immediately (stage 8).
- **Ledger / NAV settlement**: ledger `equipment` debit and `cash` credit; NAV
  includes `machine.resaleValueCents`.
- **Evidence class**: source-verified.

## Distinctness proof

`skid_loader_forks` cannot be acquired "as a free label" on the base loader:

1. `buy_machine` creates exactly one machine per catalog `equipmentId`, and
   `duplicateEquipmentAcquisition` blocks a second one.
2. The base `skid_loader`'s own catalog row lists all construct sub-tasks; the
   forks row has its own equipment id and rating. The forks is only usable as a
   separate machine row.
3. `configure_machine` resolves the attachment argument through
   `resolveFleetBinding`, which searches `state.machinery.machines` by
   `machineId` or `equipmentId` and returns `UNKNOWN_MACHINE` with
   `enablingTool: 'buy_machine'` if no owned record exists.
