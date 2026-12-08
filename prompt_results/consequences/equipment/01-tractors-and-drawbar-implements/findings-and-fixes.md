# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

No prior audit was consulted as proof. Prior `prompt_results/` are historical
only; this section records that no current gap was re-asserted from old text.

## FB-EQ01-01 — Scheduled maintenance fully restores condition at a flat quote

- **Severity:** Medium (economic)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` →
  `runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts:2683-2689`;
  `[[src/farmbench/engine/machinery.ts#machineMaintenanceCostCents]]`
  (`machinery.ts:267-273`).
- **Why it matters:** service calls `repairMachine(machine, 100 - condition, 0)`,
  i.e. a full heal to 100, for `2% of value + 12,000c`. The proportional repair
  path charges `resaleValue × gain / 100`, so at low condition the flat service
  quote is far cheaper and also erases wear history. It runs automatically at
  Night whenever overdue, so an agent can deliberately defer and get a cheap
  reset instead of paying a repair.
- **Exact fix:** in `runScheduledMaintenance`, do not pass `100 - condition`.
  Restore only service scope, e.g. reset `lastServiceEngineHours`/`odometerKm`
  and lift condition to a bounded service floor (e.g. `Math.min(condition + 15, 100)`)
  or price the gain through `repairQuoteCents(fullConditionValueCents, gain, false)`.
- **Positive regression:** machine at condition 40 with overdue hours; Night
  service posts exactly `machineMaintenanceCostCents`, condition becomes the
  bounded floor, clocks reset, one `repairs`/`cash` posting.
- **Negative regression:** attempt to jump condition 40 → 100 via service for
  less than the repair quote; assert it cannot, and assert a second service in
  the same day posts nothing.
- **Re-verified:** `runScheduledMaintenance` is defined at
  `machinery-system.ts:2614`; the full-heal call `repairMachine(machine, 100 - machine.condition, 0)`
  is at `:2684`, the flat `machineMaintenanceCostCents` debit at `:2657`, and the
  quote is `2% × value + 12,000c` (`machinery.ts:253-273`) (source-verified).

## FB-EQ01-02 (line refs corrected) — Uncalibrated till/tyre fuel uplift without the matching notice

- **Severity:** Medium (observability / material friction)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]`
  `regimeFuelUplift` (`machinery-system.ts:993-1031`) vs
  `applyCalibrationConsequences` guard (`machinery-system.ts:1194-1205`;
  originally cited as `1194-1204`). The guard now exempts `plant`,
  `bale_forage` and `bale_straw` but still `continue`s for a never-calibrated
  till/tyre machine, so the original scope holds: the cultivator-depth notice
  (`:1307-1317`) and tyre notice (`:1401-1410`) are skipped while the fuel
  uplift at `:1009-1010` still applies.
- **Why it matters:** `calibrationOverdue` treats a missing record as
  never-calibrated (`calibration.ts:304-318`), so tyre and cultivator-depth fuel
  uplift applies. But `applyCalibrationConsequences` `continue`s when
  `machine.calibrationDays === undefined` for till orders, so
  `CULTIVATOR_DEPTH_UNCALIBRATED` / `TYRES_UNCALIBRATED` notices never fire. The
  agent pays more fuel with no cause-level alert.
- **Exact fix:** evaluate the tyre and cultivator-depth notice branches before
  the early continue (or remove the continue and let each branch decide).
- **Positive regression:** fresh tractor with no `calibrationDays`, run a till
  order; assert fuel uplift > 0 AND a `CULTIVATOR_DEPTH_UNCALIBRATED` notice with
  `calibrate_equipment`.
- **Negative regression:** after `calibrate_equipment {kind:'cultivator_depth'}`,
  assert uplift is 0 and no notice is emitted.

## FB-EQ01-03 — Automatic lay-up ignores `layUpRequested` and charges per machine

- **Severity:** Low (material agent friction / economic)
- **Evidence:** source-verified
- **Location:** `applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts:2404-2527`
  (`const automatic = true;` at 2405; loop guard at 2425).
- **Why it matters:** in automatic mode every idle, serviceable machine is laid
  up once per freezing season, each posting `MACHINE_LAY_UP_COST_CENTS` (8,500c),
  regardless of `lay_up_machine`. The request flag is effectively cosmetic and
  the agent can be charged for machines it did not ask to store.
- **Exact fix:** either honour `layUpRequested` in automatic mode, or charge the
  lay-up cost once per shed/year, and document the automatic policy in the tool.
- **Positive regression:** explicit `lay_up_machine` lays up that machine and
  posts 8,500c once.
- **Negative regression:** without a request (or after shed capacity is full),
  assert no lay-up cost is posted for unrequested machines.
- **Re-verified:** `const automatic = true` at `machinery-system.ts:2405`, the
  loop guard at `:2425`, the per-machine 8,500c debit at `:2457-2474`, and
  `MACHINE_LAY_UP_COST_CENTS = 8_500` at `:2318` (source-verified).

## FB-EQ01-04 — Winterisation gate never enabled in the live system

- **Severity:** Low (advertised capability advisory only)
- **Evidence:** source-verified
- **Location:** `publishCalibrationReadinessAdvisories`
  (`machinery-system.ts:2806-2854`); `MachinerySystemOptions.machineWinterisationGateEnabled`
  (`machinery-system.ts:120-125`). `lat.md/machinery-labor.md` states the live
  factory passes neither flag.
- **Why it matters:** `winterisationDue` and the advisory are implemented, but
  no live construction enables the gate, so the advertised readiness check is
  inert; cold damage is still applied by `applyMachineColdExposure`.
- **Exact fix:** pass `machineWinterisationGateEnabled: true` where the system is
  built (or delete the dead option and the lat claim).
- **Positive regression:** freezing day with an unwinterised machine emits the
  readiness advisory and a `MACHINE_COLD_EXPOSURE` loss.
- **Negative regression:** laid-up/winterised machine emits no cold-loss notice.
- **Re-verified:** the live factory `createStandardSystems` constructs the
  machinery system with only `{ equipment }` (`systems.ts:200-203`), and
  `machineWinterisationDue` reports `gateEnabled` only when the option is
  exactly `true` (`calibration.ts:486`). Cold exposure still reads
  `winterDiesel` and lay-up protection independently
  (`machinery-system.ts:2557-2573`) (source-verified).

## FB-EQ01-05 — Dead neglect helper

- **Severity:** Low (localized helper drift)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/machinery.ts#machineryNeglectUpliftPct]]`
  (`machinery.ts:746-756`). Grep shows no caller; the live path uses
  `machineryNeglectUpliftWithLedger` (`machinery-system.ts:442`).
- **Exact fix:** delete the helper or route the live caller through it.
- **Positive regression:** breakdown probability reflects ledger debt points.
- **Negative regression:** removing the helper does not change seeded breakdown
  outcomes.
- **Re-verified:** `machineryNeglectUpliftPct` (`machinery.ts:746-756`) still has
  no caller anywhere under `src/farmbench`; the live tick calls
  `machineryNeglectUpliftWithLedger` (`machinery.ts:2002-2022`) from
  `machinery-system.ts:442` (source-verified).

## Unverified / not asserted

- Buyer refusal or collateral gate for machinery sale: **unverified** (no such
  gate found in the sale path I read).
- Runtime behaviour at seeds 1/2/3 and 365/730 days: **not re-probed**.

## Enhancement pass summary

| Finding | Disposition | Current evidence |
|---|---|---|
| FB-EQ01-01 | Confirmed | `machinery-system.ts:2614`, `:2657`, `:2684`; `machinery.ts:267-273` |
| FB-EQ01-02 | Corrected (line refs + scope note) | `machinery-system.ts:993-1031`, `:1194-1205`, `:1307-1317`, `:1401-1410` |
| FB-EQ01-03 | Confirmed | `machinery-system.ts:2318`, `:2405`, `:2425`, `:2457-2474` |
| FB-EQ01-04 | Confirmed | `systems.ts:200-203`; `calibration.ts:486`; `machinery-system.ts:2557-2573` |
| FB-EQ01-05 | Confirmed | `machinery.ts:746-756` (no caller); `:2002-2022`; `machinery-system.ts:442` |

Counts: 4 confirmed / 1 corrected / 0 invalidated / 0 new. No new defect was
added: the surrounding machinery tick, cold-exposure, lay-up and valuation
paths were re-read and no additional source-verifiable defect was found. Runtime
was not re-probed.
