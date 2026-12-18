# Stage 1 — Orientation

**Verdict: Partially functional.**

The agent can see lactation day, SCC, fat/protein, tank temperature, cooler state,
withdrawal countdown, mastitis and the next enabling tool through the public reads
`get_herd_status`, `manage_dairy action=get_dairy_status` and `get_observation`.
The gap is multi-herd truth: the per-herd readouts publish the head-weighted tank
average on every herd row, and `get_herd_status` publishes an ad-hoc `dumpShare`
(`>3 °C ? 1 : 0`) instead of the graded `tankDumpShare` the sale gate uses.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `get_observation` at `src/farmbench/tools/registry/observe.ts:316` (order 0, phase `'*'`); `get_herd_status` at `src/farmbench/tools/registry/foundation.ts:137` (foundation read, description declares `herd_id`, `detail`, `cursor`, `limit`); `manage_dairy` at `src/farmbench/tools/registry/animal-care.ts:1922` (order 94.5, domain livestock, phase `M/A/E`) | source-verified |
| Reachable | Pass | `get_observation` and `get_herd_status` are `'*'` foundation reads; `manage_dairy` requires a `dairy_cow` herd (`animal-care.ts:1932-1938`) and its `available`/`prerequisite` come from the animal-care group. `get_herd_status` pages `detail` at 25 rows/call (`lat.md/tool-plumbing.md#Time and foundation`) | source-verified |
| Executed | Pass | `buildObservation` (`src/farmbench/engine/observe.ts`) assembles `quality.dairyTanks`; `herdDetailView` (`src/farmbench/engine/observe-views.ts:4111-4305`) publishes lactation/cooler/components/hold; foundation `herdStatus` (`foundation.ts:572-588,660-686`) publishes dairy fields | source-verified |
| Effective | Partial | `HerdDetailView` includes `lactationDay`, `tankTempC`, `scc`, `milk` (`fatPct`, `proteinPct`, test stamps), `dumpShare`, `milkHold`, `withdrawal` clocks and `welfare.components.scc` (`observe.ts:1400-1519`, `observe-views.ts:4245-4286`). `manage_dairy get_dairy_status` publishes tank temp, cooler capacity, ambient, required capacity, `holdsTarget`, graded `dumpShare`, hold/screen/withdrawal and milking counts (`animal-care.ts:2301-2356`) | source-verified |
| Observable / recoverable | Partial | Alerts name enabling tools (`parlourCrew` at `observe-views.ts:5347-5377`); but `quality.dairyTanks[].tankTempC`, `herdDetailView.tankTempC` and `parlourCrew[].tankTempC` all write the same `bulkTankObservation(dairyHerds).tankTempC` onto every herd row (`observe.ts:349-356`, `observe-views.ts:4302-4304,5364`). `get_herd_status` `dumpShare` is `(herd.tankTempC ?? 3) > 3 || cooler.working === false ? 1 : 0` (`foundation.ts:674-677`), not `tankDumpShare` (graded 4→9 °C) | source-verified |
| Settled / durable | N/A | Read-only stage; no posting | source-verified |
| Repeatable / economical | Not re-probed | no observation round executed | not re-probed |

## Full trace

1. **Expose**: `get_observation` → `observeToolEntries` → `buildObservation`
   (`src/farmbench/engine/observe.ts`). `get_herd_status` → `foundationToolEntries` →
   `herdStatus` (`src/farmbench/tools/registry/foundation.ts`).
2. **Dairy slice**: `dairyHerds = state.livestock.filter(speciesId === 'dairy_cow')`;
   `bulkTank = bulkTankObservation(dairyHerds)` → `headWeightedTankTempC` →
   `tankCoolingOk`/`tankDumpShare` (`dairy-operations.ts:488-519,634-648`).
3. **Per-herd detail**: `herdDetailView` copies `lactationDay`, `tankTempC` (aggregate),
   `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare` (aggregate), target/safe/full
   thresholds, `milk.fatPct/proteinPct`, `componentTest*` stamps, `milkHold` and
   withdrawal clocks (`observe-views.ts:4111-4305`).
4. **Withdrawal chain**: `herdWithdrawalClocks` enumerates treatments via
   `withdrawalTicksRemaining`; the sale gate remains the authority
   (`lat.md/livestock.md#Herd detail and withdrawal chain`).
5. **Dairy status handler**: `manage_dairy` resolves the named `dairy_cow` herd, binds
   its tank (`herd.tankMachineId`), computes `coolerForHerdWithTank` and
   `bulkTankObservation([herd])`, and returns the full dairy block
   (`animal-care.ts:1928-1954,2301-2356`).
6. **Ledger/NAV**: none (read-only). `ObservationBasis` labels advisory vs persisted.
7. **Invariants**: `HerdObservation` fields are optional and canonical-omitted when
   absent (`observe.ts:1402-1416`).

## Findings and leads

- **Medium (MF-06)**: three read surfaces label every dairy herd with the
  head-weighted average tank temperature, while `manage_dairy cool_tank` and collect
  operate on one named herd. With two dairy herds the readout cannot tell the agent
  which herd is warm. Fix at `observe-views.ts:4304`, `observe-views.ts:5364` and
  `observe.ts:355`: publish `herd.tankTempC` per row and add a separately labelled
  aggregate field.
- **Medium (MF-11)**: `get_herd_status` `dumpShare` (`foundation.ts:674-677`) disagrees
  with `tankDumpShare` and with `manage_dairy get_dairy_status`. Fix: call
  `tankDumpShare(herd.tankTempC ?? 3)` in the foundation reader.
- **Low (MF-13)**: `manage_dairy` computes `requiredCapacityCPerTick(ambientC,
  tankTempC)` from the *current* temperature and reports `holdsTarget` against it
  (`animal-care.ts:1961-1964,2312`), so a serviced 10 °C tank reports `holdsTarget:
  true` while it will hold 10 °C rather than the 3 °C target. Fix: compute against
  `TANK_TEMP_TARGET_C` and publish both numbers.
- **Low (MF-14)**: `componentTestYearIndex`/`componentTestDay` are published in
  `observe-views.ts:4271-4276` and validated by
  `invariants-sensing-marketing-water.ts:554`, but no writer exists in `src/farmbench`.

## Not verified

No observation round was executed (`not re-probed`). Whether a real multi-herd farm
renders these conflicting labels in a provider prompt was not tested.
