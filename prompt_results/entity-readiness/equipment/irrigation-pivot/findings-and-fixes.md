# Irrigation pivot findings and fixes

No Critical finding was established from source.

---

## IP-M1 - Winterisation fee is posted at booking, before completion, and is not bound to the pivot

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry-work-orders.ts:2340-2375` (`createWinteriseIrrigationWorkOrder`); `src/farmbench/engine/water-rights.ts:938` (`WINTERISATION_COST_CENTS = 6_000`); `src/farmbench/engine/machinery-system.ts:2318` (`MACHINE_LAY_UP_COST_CENTS = 8_500`)
- **What the prompt claims**: stage 8 requires winterisation to consume persisted state and the deadline to be observable; the prompt's notes list "winter-fee (winterisation posts a lay-up fee with no delivered machine binding)" as a remaining Medium caveat.
- **What current source does**: the tool creates the work order and immediately posts 6,000 c to `utilities`/`cash`. The field is only stamped `winterisedYearIndex` when the order completes (`applyWinteriseCompletion`). The automatic Night lay-up can separately charge 8,500 c for the pivot if a shed is available.
- **Why it matters**: the agent can pay the winterisation fee and still burst if the order never completes, and can pay twice in one winter. The cost is not tied to the asset that must be protected.
- **Exact fix**: post `WINTERISATION_COST_CENTS` inside `applyWinteriseCompletion` (on completion) rather than at creation, and bind the order to a delivered pivot in the capability check; in `applyMachineLayUp`, skip the 8,500 c lay-up for a machine whose field is already winterised for the year.
- **Positive regression scenario**: an incomplete winterisation order charges nothing and the field still bursts; a completed one charges 6,000 c once and suppresses the lay-up fee.
- **Negative regression scenario**: a completed winterisation plus a shed-backed lay-up does not double-charge.
- Re-verified: `src/farmbench/tools/registry-work-orders.ts:2354-2370` posts the 6,000 c utilities/cash entry before `maybeActivateCropWorkOrder`; `src/farmbench/engine/machinery-system.ts:2318` and `:2465-2511` charge the 8,500 c lay-up separately (source-verified).

---

## IP-M2 - "Installed per field" is not enforced until `configure_machine` stamps the field

- **Severity**: Medium
- **Location**: `src/farmbench/engine/scheduler/machine-capability.ts:334-350` (guard only when `installedFieldId !== undefined`); `src/farmbench/tools/registry/machinery-configure.ts:107-115`
- **What the prompt claims**: stage 2 requires the pivot to bind only to a specific installed field and an irrigation order to name that field rather than an arbitrary target.
- **What current source does**: a freshly bought pivot has no `installedFieldId`, so the `WRONG_FIELD` gate is skipped and it can irrigate any field on its first order. The stamp is written only by `configure_machine`.
- **Why it matters**: the entity's identity ("installed per field") is not true at acquisition; one pivot can serve multiple fields without an explicit reinstallation until the agent configures it.
- **Exact fix**: require `installedFieldId` for `irrigate_run`/`winterise_irrigation` in `machine-capability.ts` (return `WRONG_FIELD` with `enablingTool: 'configure_machine'` when undefined), or stamp the field at purchase from the order's field.
- **Positive regression scenario**: an unconfigured pivot is refused on any field with a specific code.
- **Negative regression scenario**: a configured pivot on its field proceeds unchanged.
- Re-verified: `src/farmbench/engine/scheduler/machine-capability.ts:336-350` still guards on `machine.installedFieldId !== undefined`; `src/farmbench/tools/registry/machinery-configure.ts:107-118` validates and `:533,680-681` stamps the field (source-verified).

---

## IP-M3 - One irrigation pass posts two energy channels (diesel engine plus electric pump)

- **Severity**: Medium
- **Location**: `src/farmbench/engine/machinery-system.ts:380-425` (generic diesel burn at the catalog 12 L/h); `src/farmbench/engine/water-rights.ts:1772-1779` (`irrigationEnergyKwh` and the electricity expense)
- **What the prompt claims**: stage 3/5 describe pump fuel through `machineFuelBurnL`; stage 9 describes the water balance.
- **What current source does**: the pivot is a self-propelled power unit with a 100 L diesel tank and burns 12 L/h while the irrigation settlement also computes pumping kWh and posts an electricity tariff.
- **Why it matters**: the same water is charged twice for energy, which distorts the pivot's economics and could make a profitable pivot look unprofitable (or vice versa).
- **Exact fix**: decide one authority. Either set the pivot's catalog `fuel_l_per_hour` to 0 and keep the electric pump, or pass a zero energy tariff for pivot-driven orders in `applyIrrigateCompletion`. Document the choice in `lat.md/land-water.md`.
- **Positive regression scenario**: an irrigation pass posts exactly one energy line and the reconciliation matches.
- **Negative regression scenario**: a contractor irrigation still posts its pump electricity.
- Re-verified: `src/farmbench/engine/machinery-system.ts:390-418` burns diesel through `machineFuelBurnL` when the pivot is the bound power unit (catalog `fuel_l_per_hour: 12`, `equipment.json:538`); `src/farmbench/engine/water-rights.ts:1770-1791` separately computes pumping kWh and posts the electricity tariff (source-verified).

---

## IP-L1 - Cold exposure is a decaying loss, not a six-night annual cap

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery-system.ts:2577-2588` (`1/(1+exposureCount*0.25)` decay); `src/farmbench/engine/machinery.ts:1525-1542` (8% per-night cap)
- **What the prompt claims**: stage 8 says `machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year.
- **What current source does**: each night's loss is 8% capped and decays with the exposure count; there is no hard six-exposure stop.
- **Why it matters**: the prompt's calibration description is stale; the mechanic is real but unbounded in count.
- **Exact fix**: either add an explicit `MAX_COLD_EXPOSURE_NIGHTS = 6` stop in `applyMachineColdExposure`, or update the prompt/doc to the decaying model.
- **Positive regression scenario**: the seventh exposure night loses nothing if the cap is added.
- **Negative regression scenario**: the first three nights keep the current losses.
- Re-verified: `src/farmbench/engine/machinery-system.ts:2574-2593` decays the loss by `max(0.1, 1/(1+exposureCount*0.25))` with no six-exposure stop; `src/farmbench/engine/machinery.ts:1537-1541` caps one night at 8% (source-verified).

---

## IP-L2 - `waterStressFactor` named by the prompt is advisory; the live path uses `etDeficitYieldFactor`

- **Severity**: Low
- **Location**: `src/farmbench/engine/yield.ts:90-99`; `src/farmbench/engine/agronomy.ts:185`, `:230-238`
- **What the prompt claims**: stage 9 says irrigation changes the balance that `waterStressFactor` and the crop yield path consume.
- **What current source does**: `waterStressFactor` has no production caller; live water stress is `etDeficitYieldFactor` over `WATER_STRESS_KY`.
- **Why it matters**: prompt drift only; the yield effect is real.
- **Exact fix**: amend the prompt (or add a doc note) to name `etDeficitYieldFactor`.
- **Positive regression scenario**: n/a (documentation).
- **Negative regression scenario**: n/a.
- Re-verified: `src/farmbench/engine/yield.ts:88-99` documents `waterStressFactor` as advisory with no production settlement caller; the live path is `etDeficitYieldFactor` in `src/farmbench/engine/agronomy.ts:228-241` (source-verified).

## Enhancement pass summary

| ID | Disposition |
|---|---|
| IP-M1 | Confirmed - fee still posts at booking, lay-up still charges separately |
| IP-M2 | Confirmed - field stamp still optional at acquisition |
| IP-M3 | Confirmed - diesel burn and electric pumping cost both post |
| IP-L1 | Confirmed - decaying exposure, no six-night cap |
| IP-L2 | Confirmed - `waterStressFactor` advisory; `etDeficitYieldFactor` is the live path |
| New | 0 |

Confirmed 5 / corrected 0 / invalidated 0 / new 0. All dispositions are source-verified against the current tree; runtime was not re-probed.
