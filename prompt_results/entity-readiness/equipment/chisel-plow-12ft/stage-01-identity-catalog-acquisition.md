# Stage 01 — Identity, catalog and acquisition

**Stage question:** Does `chisel_plow_12ft` resolve exactly once as a tillage T1 `till` implement with 1,400,000¢/735,000¢/31,500¢, a 0-day lead, 150 hp and 3.7 m, arrive as a condition-60 starting unit with a 600,000¢ resale anchor, and can it be bought or leased once for accurate cash?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (prices consumed) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Guard gap (duplicate buy) | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| One row `chisel_plow_12ft`, tillage/T1/tractor, 150 hp, 3.7 m, capabilities `["till"]`, lead 0 | `src/farmbench/catalog/data/equipment.json:303-327` | source-verified | true |
| Prices 1,400,000 / 735,000 / 31,500 | same row | source-verified | true |
| Duplicate machine IDs rejected at load | `src/farmbench/catalog/equipment.ts:198-204` (`parseEquipmentCatalog`) | source-verified | true |
| Starting fleet unit condition 60, resale 600,000 | `equipment.json:1050-1055` | source-verified | true |
| Buy debits cash once, used arrives condition 58 | `src/farmbench/engine/equipment-acquisition.ts:63` (`buyMachine`); `src/farmbench/engine/machinery.ts:639` (`USED_MACHINE_CONDITION`) | source-verified | true |
| Lease is 12 months, first due now, 11 scheduled | `src/farmbench/tools/registry/machinery.ts:1653` (`lease_machine`) | source-verified | true |
| Second buy of a starting-fleet id is allowed | `src/farmbench/tools/registry/machinery.ts:607-610` (`duplicateEquipmentAcquisition`) | source-verified | gap |

## Trace

`get_machinery_status` (`tools/registry/machinery.ts:632`) projects the catalog row (including `workingWidthM`) -> `buy_machine` / `lease_machine` (`machinery.ts:820`, `:1653`) validate catalog id, tier, cash, lead/horizon -> `buyMachine` (`engine/equipment-acquisition.ts:63`) appends the machine and debits cash (or `applyEffects` posts the ledger leg and calls it with `cashAlreadyPosted`) -> idempotent replay via `equipment_order:` marker -> persisted in `state.machinery.machines` -> `assertStateInvariants` on post-invoke state (`engine/state/invariants.ts:117`) -> NAV machinery bucket (`engine/scoring.ts:574`).

## Specifics and gaps

- T1 has no tier gate (`machineTierAllowedFor` returns true for T1, `equipment-acquisition.ts`), so no certification is needed.
- Used price is 52.5% of new and delivers immediately; new lead is 0, so `machineAvailableOrdinal` is null and the unit is available at once.
- **Gap:** `duplicateEquipmentAcquisition` explicitly returns `false` when the id is in `starting_fleet`, so an agent that already owns the opening plow can buy a second identical unit. This is the documented COMMON-01 caveat, still open for this entity.
