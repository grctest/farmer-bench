# Stage 1: Identity, catalog and acquisition

**Stage verdict: Fully functional.** Evidence class: **source-verified** for wiring/arithmetic, **committed-artifact** for catalog rows. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine` (order 44), `sell_machine`, `lease_machine` (order 68), `get_machine_status` (order 43) in `machinery.ts#machineryToolEntries`; provider-visible, one entry each |
| Reachable | PASS | `availableToolsForState` admits machinery tools; `machineTierAllowedFor` is permissive for T1; cash and lead-time state gates are explicit codes |
| Executed | PASS | `buyMachine` / `leaseMachineCostCents` route through `applyEffects` and `recordPurchaseBasis`; dispatcher commits replacement state |
| Effective | PASS | cash debited once, machine minted, `resaleValueCents`/`fullConditionValueCents` stamped, NAV reads `machine.resaleValueCents` (`scoring.ts`, line 781) |
| Observable and recoverable | PASS | status returns catalog anchor, resale, basis, sale quote; `INSUFFICIENT_CASH` names `borrow_operating_line` |
| Settled and durable | PASS | balanced `equipment`/`cash` posting, owner hours, covenant capex, purchase sequence marker; invariants post-invoke |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run; used-unit basis is an intentional anti-flip discount (see economic note) |

## Trace

- **Public tool / schema:** `buy_machine` (`tools/registry/machinery.ts#machineryToolEntries`, line 831) accepts `equipmentId`, `used`, `options/optionIds`, `recommendationId` (the last admitted by `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, lines 1367–1373 — COMMON-06 resolved). `lease_machine` (line 1681) and `sell_machine` (line 1460) are separate entries.
- **Registration / availability:** single `TOOL_REGISTRY` entry per name; `TOOL_BY_NAME` throws on duplicates during construction; machinery tools are provider-visible and phase `M/A/E`.
- **Handler / engine:** `catalog/equipment.ts#parseEquipmentCatalog` validates unique ids and starting-fleet references (lines 191–224); `EQUIPMENT_OPERATIONS` includes `spray` (line 12). `equipment.json` row 142–167: `sprayer_pull_60ft`, "Pull-type sprayer (60 ft)", sprayer/T1, `mount: tractor`, `required_power_hp: 75`, `working_width_m: 18.3`, `acres_per_hour: 7`, 2,200,000¢ / 1,155,000¢ / 49,500¢, `lead_time_days: 7`, `capabilities: ["spray"]`. Starting-fleet row 1045–1049: condition 60, 800,000¢ anchor.
- **Mutation:** `buy_machine` computes `costCents` (new/used + options), sets `fullConditionBasisCents = used ? purchase_price_cents : costCents`, condition `58` used (`USED_MACHINE_CONDITION`) or 100 new, `engineHours` 2000/0, stamps `resaleValueCents` at `realisticResaleValueCents` for used (lines 1162–1196), `availableYearIndex/Day` at order + lead (lines 1229–1237), then posts `equipment`/`cash` and calls `buyMachine` (lines 1250–1270). `leaseMachineCostCents = monthly × months` (`equipment-acquisition.ts`, lines 102–107).
- **Scheduler/Night:** `machinery-system.ts#applyDeliveryNotices` (line 687) emits a once-keyed `MACHINE_DELIVERED` notice at the availability ordinal; binding still checks `machineDelivered` (`machinery.ts`, lines 699–718).
- **Persistence/invariants:** `scoring.ts` machinery bucket sums `machine.resaleValueCents`; `assertStateInvariants` runs on post-invoke state (`dispatcher.ts`, line 1620) and `runTick` (line 117).
- **Observation:** `get_machine_status` publishes `catalogResaleAnchorCents`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `conditionAtResaleCents` (machinery.ts registry, lines 809–821).
- **Settlement:** one 2,200,000¢/1,155,000¢ `equipment` debit and matching `cash` credit; owner hours 0.25 (`EQUIPMENT_ACQUISITION_OWNER_HOURS`).

## Entity-specific checks

- Catalog values match the prompt exactly (T1 sprayer, 75 hp, 18.3 m, 7 ac/h, 7-day lead, 2.2M/1.155M/49.5k).
- Used unit arrives condition 58 / 2,000 h; starting fleet condition 60 with an 800,000¢ anchor.
- **Economic note (source-verified):** the starting fleet's 800,000¢ anchor is divided back by condition to a 1,333,333¢ full basis and carried at a 600,000¢ appraisal basis (`scenario.ts#buildStartingState`, lines 590–640). The used purchase is deliberately minted at its sale-quote basis (≈478,500¢ for 1,155,000¢ paid) to prevent flipping; the receipt discloses `resaleValueCents`. This is by-design, not state corruption (see `findings-and-fixes.md#Resolved since prior audit`).
- Lead time applies to new units; used kit is immediate (`buy_machine` line 1157 comment and `delivered` field line 1289).

## Findings

- No stage-specific open finding. Prior SP16-USED-NAV is resolved/by-design.

Back to the [pack index](README.md).
